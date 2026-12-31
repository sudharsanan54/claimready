import { createFileRoute, Link } from '@tanstack/react-router'
import {
  useMutation,
  usePaginatedQuery,
  useQuery_experimental as useQuery,
} from 'convex/react'
import type { FunctionReturnType } from 'convex/server'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { api } from '../../convex/_generated/api'
import { Papers } from '../app/Papers'
import { Sign } from '../app/Sign'
import {
  codeOf,
  dayWords,
  lowerFirst,
  momentWords,
  placeWords,
  progress,
  roleWords,
  type Paper,
} from '../app/words'

export const Route = createFileRoute('/claims/$claimId')({
  // Never the claim's name: titles end up in browser history.
  head: () => ({ meta: [{ title: 'Claim | ClaimReady' }] }),
  component: () => {
    const { claimId } = Route.useParams()
    return <ClaimPage key={claimId} claimId={claimId} />
  },
})

type Claim = FunctionReturnType<typeof api.claims.get>

/**
 * Opens the claim, which writes a line in its history, then keeps it open
 * while someone is using the page. Left alone, it closes within 14 minutes, and
 * only a person can open it again.
 */
function useOpening(claimId: string) {
  const open = useMutation(api.claims.open)
  const keepOpen = useMutation(api.claims.keepOpen)
  const [state, setState] = useState<'opening' | 'open' | 'missing' | 'failed'>(
    'opening',
  )
  const reopen = useCallback(
    () =>
      open({ claimId }).then(
        () => setState('open'),
        (error: unknown) =>
          setState(codeOf(error) === 'not_found' ? 'missing' : 'failed'),
      ),
    [open, claimId],
  )

  useEffect(() => {
    void reopen()
    let used = false
    const use = () => (used = true)
    const signs = ['pointerdown', 'keydown', 'scroll'] as const
    for (const sign of signs) addEventListener(sign, use, { passive: true })
    const timer = setInterval(
      () => {
        // If this fails, the claim stays readable until its pass ends.
        if (used) keepOpen({ claimId }).catch(() => {})
        used = false
      },
      4 * 60 * 1000,
    )
    return () => {
      clearInterval(timer)
      for (const sign of signs) removeEventListener(sign, use)
    }
  }, [reopen, keepOpen, claimId])

  return { state, reopen }
}

function ClaimPage({ claimId }: { claimId: string }) {
  const { state, reopen } = useOpening(claimId)
  const args = state === 'open' ? { claimId } : 'skip'
  const claim = useQuery({ query: api.claims.get, args })
  const papers = useQuery({ query: api.papers.list, args })

  if (state === 'missing')
    return (
      <>
        <h1>We can’t find this claim</h1>
        <p className="lead">
          It may have been deleted, or your access may have ended. The patient
          can tell you.
        </p>
        <Link to="/claims" className="btn">
          See your claims
        </Link>
      </>
    )
  if (state === 'failed' || (claim.status === 'error' && !isClosed(claim)))
    return (
      <>
        <h1>We couldn’t open this claim</h1>
        <p className="lead">Nothing is lost. Please try again.</p>
        <button className="btn" onClick={() => void reopen()}>
          Try again
        </button>
      </>
    )
  if (claim.status === 'error')
    return (
      <>
        <h1>This claim has closed</h1>
        <p className="lead">
          We close a claim when nobody has used it for about 10 minutes, so that
          someone passing by can’t read it.
        </p>
        <button className="btn" onClick={() => void reopen()}>
          Open it again
        </button>
      </>
    )
  if (claim.status === 'pending' || papers.status !== 'success')
    return <p role="status">Opening the claim…</p>
  return <Folder claim={claim.data} papers={papers.data} claimId={claimId} />
}

const isClosed = (result: { error?: unknown }) =>
  codeOf(result.error) === 'not_found'

function Folder({
  claim,
  papers,
  claimId,
}: {
  claim: Claim
  papers: Paper[]
  claimId: string
}) {
  const tabs = [
    { id: 'next', label: 'Next step' },
    { id: 'papers', label: 'Papers' },
    ...(claim.role === 'owner' ? [{ id: 'people', label: 'Who can see' }] : []),
  ]
  const [chosen, setChosen] = useState('next')
  const list = useRef<HTMLDivElement>(null)

  function arrows(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    const now = tabs.findIndex((tab) => tab.id === chosen)
    const next = (now + step + tabs.length) % tabs.length
    setChosen(tabs[next].id)
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next].focus()
  }

  return (
    <div className="file">
      <p className="filename">{claim.nickname}</p>
      <div
        role="tablist"
        aria-label="Parts of this claim"
        className="tabs"
        ref={list}
        onKeyDown={arrows}
      >
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={chosen === id}
            aria-controls="sheet"
            tabIndex={chosen === id ? 0 : -1}
            onClick={() => setChosen(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="folder">
        <div
          className="sheet"
          id="sheet"
          role="tabpanel"
          aria-labelledby={`tab-${chosen}`}
        >
          {chosen === 'next' && (
            <NextStep
              claim={claim}
              papers={papers}
              seePapers={() => {
                setChosen('papers')
                document.getElementById('tab-papers')?.focus()
              }}
            />
          )}
          {chosen === 'papers' && (
            <Papers claimId={claimId} papers={papers} role={claim.role} />
          )}
          {chosen === 'people' && <People claimId={claimId} />}
        </div>
      </div>
    </div>
  )
}

function NextStep({
  claim,
  papers,
  seePapers,
}: {
  claim: Claim
  papers: Paper[]
  seePapers: () => void
}) {
  const cashless = claim.type === 'cashless'
  const { wanted, missing, next } = progress(papers)
  const where =
    next?.place === 'home'
      ? 'You can do this one at home.'
      : next && next.place !== 'elsewhere'
        ? `Ask ${lowerFirst(placeWords[next.place])}.`
        : ''
  return (
    <>
      {next ? (
        <Sign title={`Next: get the ${lowerFirst(next.title)}`}>
          <p>
            {where}{' '}
            {missing.length === 1
              ? 'It is the last paper on the list.'
              : `After that, ${missing.length - 1} more to get.`}
          </p>
        </Sign>
      ) : (
        <Sign
          title={
            cashless
              ? 'Next: check with the insurance desk'
              : 'Next: send the claim'
          }
        >
          <p>
            Every paper on the list is ready. Keep a copy of everything you hand
            over. The insurer may still ask for more.
          </p>
        </Sign>
      )}
      <ol className="route">
        <li className="stop">
          <h2>In hospital</h2>
          <p>
            {claim.dischargedOn
              ? `${dayWords(claim.admittedOn)} to ${dayWords(claim.dischargedOn)}`
              : `From ${dayWords(claim.admittedOn)}`}
            . {claim.hospital}.
          </p>
        </li>
        <li className="stop now">
          <span className="here">You are here</span>
          <h2>{next ? 'Collecting papers' : 'Papers ready'}</h2>
          <p>
            {wanted.length - missing.length} of {wanted.length} ready.
          </p>
          <button className="btn" onClick={seePapers}>
            See the papers
          </button>
        </li>
        <li className="stop ahead">
          <h2>Send the claim</h2>
          <p>
            {cashless ? 'The hospital sends it to ' : 'You send it to '}
            {claim.insurer}.{' '}
            {claim.daysToSend
              ? `Your policy allows ${claim.daysToSend} days after leaving hospital.`
              : 'Look in the policy for how many days you have.'}
          </p>
        </li>
        <li className="stop ahead">
          <h2>Insurer answers</h2>
          <p>They may ask questions first.</p>
        </li>
        <li className="stop ahead">
          <h2>Money paid</h2>
          <p>
            {cashless
              ? 'To the hospital. You pay for anything the policy leaves out.'
              : 'To the bank account on your claim form.'}
          </p>
        </li>
      </ol>
    </>
  )
}

function People({ claimId }: { claimId: string }) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.claims.history,
    { claimId },
    { initialNumItems: 20 },
  )
  return (
    <>
      <h1>Who can see this claim</h1>
      <p className="lead">
        Only you. Inviting family or the hospital desk comes in a later part.
      </p>
      <h2 className="section">Who has looked</h2>
      <p className="lead">
        Each time someone opens this claim or a file in it, it is written here.
        Nobody can edit the list.
      </p>
      {status === 'LoadingFirstPage' ? (
        <p role="status">Opening the list…</p>
      ) : (
        <ul className="log">
          {results.map((line) => (
            <li key={line.id}>
              <time dateTime={new Date(line.at).toISOString()}>
                {momentWords(line.at)}
              </time>
              <span>
                {line.you ? 'You' : roleWords[line.role]}{' '}
                {
                  {
                    created: 'added this claim',
                    opened: 'opened this claim',
                    addedFile: 'added a file: ',
                    openedFile: 'opened a file: ',
                    removedFile: 'removed a file: ',
                  }[line.action]
                }
                {line.paper}
              </span>
            </li>
          ))}
        </ul>
      )}
      {status === 'CanLoadMore' && (
        <button className="btn quiet" onClick={() => loadMore(20)}>
          Show earlier visits
        </button>
      )}
    </>
  )
}
