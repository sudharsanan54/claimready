import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { api } from '../../convex/_generated/api'
import {
  checkNewClaim,
  type NewClaim,
  type Problems,
} from '../../convex/lib/newClaim'
import { codeOf } from '../app/words'

export const Route = createFileRoute('/claims/new')({
  head: () => ({ meta: [{ title: 'Add a claim | ClaimReady' }] }),
  component: AddClaim,
})

const types: Array<[NewClaim['type'], string, string]> = [
  ['paid', 'We paid the hospital', 'You send the papers and get money back.'],
  ['cashless', 'Cashless', 'The insurer pays the hospital directly.'],
  [
    'accident',
    'We paid, after an accident',
    'A police or accident record is usually needed too.',
  ],
]

function read(form: HTMLFormElement): NewClaim {
  const data = new FormData(form)
  const text = (name: string) => String(data.get(name) ?? '').trim()
  return {
    nickname: text('nickname'),
    type: text('type') as NewClaim['type'],
    hospital: text('hospital'),
    insurer: text('insurer'),
    admittedOn: text('admittedOn'),
    dischargedOn: text('dischargedOn') || null,
    daysToSend: text('daysToSend') ? Number(text('daysToSend')) : null,
  }
}

function AddClaim() {
  const create = useMutation(api.claims.create)
  const navigate = useNavigate()
  const form = useRef<HTMLFormElement>(null)
  const [problems, setProblems] = useState<Problems>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function show(found: Problems) {
    setProblems(found)
    const first = Object.keys(found)[0]
    if (first)
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setFailure(null)
    const claim = read(event.currentTarget)
    const found = checkNewClaim(claim, Date.now())
    show(found)
    if (Object.keys(found).length > 0) return
    setSaving(true)
    try {
      const claimId = await create(claim)
      await navigate({ to: '/claims/$claimId', params: { claimId } })
    } catch (error) {
      setSaving(false)
      const code = codeOf(error)
      if (code === 'invalid')
        show(
          (error as ConvexError<{ fields: Record<string, string> }>).data
            .fields,
        )
      else if (code === 'too_many_claims')
        setFailure('You already have 20 claims, which is the most we keep.')
      else
        setFailure('We couldn’t save this claim. Nothing was lost. Try again.')
    }
  }

  const field = (
    name: keyof NewClaim,
    label: string,
    hint: string,
    input: (props: {
      id: string
      name: string
      'aria-invalid': boolean
      'aria-describedby': string
    }) => ReactNode,
  ) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <p id={`${name}-help`} className="hint">
        {hint}
        {problems[name] && <strong>{problems[name]}</strong>}
      </p>
      {input({
        id: name,
        name,
        'aria-invalid': !!problems[name],
        'aria-describedby': `${name}-help`,
      })}
    </div>
  )

  return (
    <>
      <h1>Add a claim</h1>
      <p className="lead">
        Use an invented person. Whoever adds a claim controls it, and decides
        who else can see it.
      </p>
      <form ref={form} className="sheet form" onSubmit={submit} noValidate>
        {field(
          'nickname',
          'A name for this claim',
          'Something you will recognise, like “Appa, December”. Leave out the illness.',
          (props) => (
            <input {...props} autoComplete="off" />
          ),
        )}
        <fieldset>
          <legend>How is it being paid?</legend>
          {types.map(([value, label, hint], index) => (
            <label key={value} className="choice">
              <input
                type="radio"
                name="type"
                value={value}
                defaultChecked={index === 0}
              />
              <span>
                <b>{label}</b>
                {hint}
              </span>
            </label>
          ))}
        </fieldset>
        {field(
          'hospital',
          'Hospital',
          'As it is written on the bill.',
          (props) => (
            <input {...props} autoComplete="off" />
          ),
        )}
        {field(
          'insurer',
          'Insurance company',
          'It is on the policy card.',
          (props) => (
            <input {...props} autoComplete="off" />
          ),
        )}
        {field(
          'admittedOn',
          'Day they went into hospital',
          'For planned cashless treatment, this can be a day to come.',
          (props) => (
            <input {...props} type="date" />
          ),
        )}
        {field(
          'dischargedOn',
          'Day they came home',
          'Leave it empty if they are still there.',
          (props) => (
            <input {...props} type="date" />
          ),
        )}
        {field(
          'daysToSend',
          'Days your policy gives you to send the claim',
          'Look for “claim submission” in the policy. Leave it empty if you haven’t found it. We never guess it.',
          (props) => (
            <input {...props} inputMode="numeric" autoComplete="off" />
          ),
        )}
        {failure && (
          <p className="problem" role="alert">
            {failure}
          </p>
        )}
        <div className="row">
          <button className="btn" disabled={saving}>
            {saving ? 'Saving…' : 'Save this claim'}
          </button>
          <Link to="/claims" className="btn quiet">
            Go back
          </Link>
        </div>
      </form>
    </>
  )
}
