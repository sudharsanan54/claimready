import { useAction, useMutation } from 'convex/react'
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { api } from '../../convex/_generated/api'
import { checklist, places } from '../../convex/lib/checklist'
import { MOST_BYTES } from '../../convex/lib/fileKind'
import { prepare } from './photo'
import { codeOf, dayWords, placeWords, progress, type Paper } from './words'

type PaperFile = Paper['files'][number]
type Opened = { name: string; type: string; url: string }

const failures: Record<string, string> = {
  wrong_kind:
    'That isn’t a PDF, JPG or PNG. Take a photo of the paper instead.',
  too_big: 'That file is over 5 MB. Take a photo of the paper instead.',
  too_many_files: 'This claim already has 25 files, which is the most we keep.',
  too_much:
    'Your files have reached 50 MB, which is the most we keep. Remove one first.',
  enough_today:
    'You’ve added or opened many files today. Please carry on tomorrow.',
  too_many_papers:
    'This claim already has 40 papers, which is the most we keep.',
}
const failureWords = (error: unknown) =>
  failures[codeOf(error) ?? ''] ??
  'That didn’t work, and nothing was changed. Please try again.'

export function Papers({
  claimId,
  papers,
  role,
}: {
  claimId: string
  papers: Paper[]
  role: 'owner' | 'helper' | 'desk' | 'reviewer'
}) {
  const [opened, setOpened] = useState<Opened | null>(null)
  const { wanted, missing } = progress(papers)
  const ready = wanted.length - missing.length
  const mayAdd = role !== 'reviewer'

  return (
    <>
      <h1>
        {missing.length === 0
          ? 'You have every paper on the list'
          : `${missing.length} ${missing.length === 1 ? 'paper' : 'papers'} still to get`}
      </h1>
      <p className="lead">
        Grouped by where to ask, so you make fewer trips. Tick a paper when you
        have it. Your insurer may ask for others.
      </p>
      <progress
        max={wanted.length}
        value={ready}
        aria-label="Papers ready"
      ></progress>
      <p>
        {ready} of {wanted.length} ready
      </p>
      {mayAdd && (
        <p className="lead">
          Add invented papers only, never real ones.{' '}
          <a href="/sample-discharge-summary.pdf" download>
            Save a sample to try
          </a>
        </p>
      )}

      {places
        .filter((place) => papers.some((paper) => paper.place === place))
        .map((place) => (
          <section key={place} className="place">
            <h2>{placeWords[place]}</h2>
            <ul>
              {papers
                .filter((paper) => paper.place === place)
                .map((paper) => (
                  <PaperRow
                    key={paper.id}
                    {...{ claimId, paper, mayAdd, setOpened }}
                    mayRemoveAny={role === 'owner'}
                  />
                ))}
            </ul>
          </section>
        ))}

      {mayAdd && <AddPaper claimId={claimId} />}
      <p className="hint sources">
        List last checked on {dayWords(checklist.version)}, from{' '}
        {checklist.sources.map(({ name, url }, i) => (
          <span key={url}>
            {i > 0 && ' and '}
            <a href={url} target="_blank" rel="noreferrer">
              {name}
            </a>
          </span>
        ))}
        . If your insurer’s list is different, follow theirs.
      </p>
      {opened && <Viewer file={opened} close={() => setOpened(null)} />}
    </>
  )
}

function PaperRow({
  claimId,
  paper,
  mayAdd,
  mayRemoveAny,
  setOpened,
}: {
  claimId: string
  paper: Paper
  mayAdd: boolean
  mayRemoveAny: boolean
  setOpened: (file: Opened) => void
}) {
  const setStatus = useMutation(api.papers.setStatus).withOptimisticUpdate(
    (store, { paperId, status, reason }) => {
      const list = store.getQuery(api.papers.list, { claimId })
      if (list)
        store.setQuery(
          api.papers.list,
          { claimId },
          list.map((p) => (p.id === paperId ? { ...p, status, reason } : p)),
        )
    },
  )
  const addFile = useAction(api.files.add)
  const viewFile = useAction(api.files.view)
  const removeFile = useMutation(api.files.remove)
  const [busy, setBusy] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)

  async function doing(words: string, work: () => Promise<unknown>) {
    setFailure(null)
    setBusy(words)
    try {
      await work()
    } catch (error) {
      setFailure(failureWords(error))
    }
    setBusy(null)
  }

  const mark = (status: Paper['status'], reason: string | null = null) =>
    void setStatus({ claimId, paperId: paper.id, status, reason }).catch(
      (error: unknown) => setFailure(failureWords(error)),
    )

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0]
    event.target.value = ''
    if (!chosen) return
    void doing('Adding your file…', async () => {
      const ready = await prepare(chosen).catch(() => null)
      if (!ready) return setFailure(failures.wrong_kind)
      if (ready.bytes.byteLength > MOST_BYTES)
        return setFailure(failures.too_big)
      await addFile({ claimId, paperId: paper.id, ...ready })
    })
  }

  const open = (file: PaperFile) =>
    doing('Opening the file…', async () => {
      const { name, type, bytes } = await viewFile({ claimId, fileId: file.id })
      const url = URL.createObjectURL(new Blob([bytes], { type }))
      if (type !== 'application/pdf') return setOpened({ name, type, url })
      save(url, name)
      // The browser needs a moment to start saving it.
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    })

  const id = `paper-${paper.id}`
  const settled = paper.status === 'notNeeded' || paper.status === 'rejected'
  return (
    <li className="paper">
      <input
        type="checkbox"
        id={id}
        checked={paper.status === 'ready'}
        disabled={!mayAdd}
        aria-describedby={`${id}-status`}
        onChange={(event) => mark(event.target.checked ? 'ready' : 'needed')}
      />
      <div>
        <label htmlFor={id}>{paper.title}</label>
        {paper.why && <p className="hint">{paper.why}</p>}
        <p id={`${id}-status`} className={`status ${paper.status}`}>
          {
            {
              needed: 'Still to get',
              ready: 'Ready',
              notNeeded: `Not needed: ${paper.reason}`,
              rejected: `Sent back: ${paper.reason}`,
            }[paper.status]
          }
        </p>
        {paper.say && paper.status !== 'ready' && (
          <details>
            <summary>What to say</summary>
            <p className="say">“{paper.say}”</p>
          </details>
        )}

        {paper.files.length > 0 && (
          <ul className="attached">
            {paper.files.map((file) => (
              <li key={file.id}>
                <span>{file.name}</span>
                <button
                  className="link"
                  disabled={busy !== null}
                  onClick={() => void open(file)}
                >
                  {file.type === 'application/pdf' ? 'Save' : 'Open'}
                  <span className="unseen"> {file.name}</span>
                </button>
                {(mayRemoveAny || file.mine) && (
                  <button
                    className="link"
                    disabled={busy !== null}
                    onClick={() => {
                      if (confirm(`Remove ${file.name}? This can’t be undone.`))
                        void doing('Removing the file…', () =>
                          removeFile({ claimId, fileId: file.id }),
                        )
                    }}
                  >
                    Remove<span className="unseen"> {file.name}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {paper.hidden > 0 && (
          <p className="hint">
            {paper.hidden === 1 ? 'One file is' : `${paper.hidden} files are`}{' '}
            here that you can’t open. The patient can show you.
          </p>
        )}
        {mayAdd && (
          <div className="row">
            <label className="btn quiet pick">
              Add a photo or PDF
              <span className="unseen"> for {paper.title}</span>
              <input
                type="file"
                className="unseen"
                accept="application/pdf,image/*"
                disabled={busy !== null}
                onChange={choose}
              />
            </label>
            {settled && (
              <button className="link" onClick={() => mark('needed')}>
                Put it back on the list
                <span className="unseen">: {paper.title}</span>
              </button>
            )}
          </div>
        )}
        {mayAdd && !settled && <Settle title={paper.title} mark={mark} />}
        <p role="status">{busy}</p>
        {failure && (
          <p className="problem" role="alert">
            {failure}
          </p>
        )}
      </div>
    </li>
  )
}

/** Marks a paper as not needed or sent back, with the reason. */
function Settle({
  title,
  mark,
}: {
  title: string
  mark: (status: Paper['status'], reason: string) => void
}) {
  const [reason, setReason] = useState('')
  const [empty, setEmpty] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  function settle(status: 'notNeeded' | 'rejected') {
    if (reason.trim()) return mark(status, reason)
    setEmpty(true)
    input.current?.focus()
  }

  return (
    <details>
      <summary>
        Not needed, or sent back?<span className="unseen"> {title}</span>
      </summary>
      <div className="field">
        <label>
          Why?
          <input
            ref={input}
            value={reason}
            maxLength={200}
            autoComplete="off"
            aria-invalid={empty}
            placeholder="For example: there was no operation"
            onChange={(event) => {
              setReason(event.target.value)
              setEmpty(false)
            }}
          />
        </label>
        {empty && (
          <p className="hint" role="alert">
            <strong>Write a few words first, so everyone knows why.</strong>
          </p>
        )}
      </div>
      <div className="row">
        <button className="btn quiet" onClick={() => settle('notNeeded')}>
          Not needed
        </button>
        <button className="btn quiet" onClick={() => settle('rejected')}>
          Insurer sent it back
        </button>
      </div>
    </details>
  )
}

function AddPaper({ claimId }: { claimId: string }) {
  const addExtra = useMutation(api.papers.addExtra)
  const [failure, setFailure] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const title = String(data.get('title')).trim()
    if (!title) {
      setFailure('Write the name of the paper first.')
      form.querySelector('input')?.focus()
      return
    }
    try {
      await addExtra({
        claimId,
        title,
        place: String(data.get('place')) as Paper['place'],
      })
      form.reset()
      setFailure(null)
    } catch (error) {
      setFailure(failureWords(error))
    }
  }

  return (
    <form className="place extra" onSubmit={submit} noValidate>
      <h2>Did the insurer ask for something else?</h2>
      <div className="field">
        <label htmlFor="extra-title">Name of the paper</label>
        <input
          id="extra-title"
          name="title"
          maxLength={80}
          autoComplete="off"
          aria-invalid={failure !== null}
          aria-describedby="extra-problem"
        />
      </div>
      <div className="field">
        <label htmlFor="extra-place">Where to ask</label>
        <select id="extra-place" name="place">
          {places.map((place) => (
            <option key={place} value={place}>
              {place === 'elsewhere' ? 'Somewhere else' : placeWords[place]}
            </option>
          ))}
        </select>
      </div>
      <p id="extra-problem" className="hint" role="alert">
        {failure && <strong>{failure}</strong>}
      </p>
      <button className="btn quiet">Add it to the list</button>
    </form>
  )
}

function save(url: string, name: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
}

/** Shows one photo. It lives in this page's memory and is gone when closed. */
function Viewer({ file, close }: { file: Opened; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
    return () => URL.revokeObjectURL(file.url)
  }, [file.url])

  return (
    <dialog ref={dialog} onClose={close} aria-labelledby="viewer-name">
      <div className="row">
        <h2 id="viewer-name">{file.name}</h2>
        <button className="btn" onClick={() => dialog.current?.close()}>
          Close
        </button>
        <button className="btn quiet" onClick={() => save(file.url, file.name)}>
          Save a copy
        </button>
      </div>
      <img src={file.url} alt={`Photo of ${file.name}`} />
    </dialog>
  )
}
