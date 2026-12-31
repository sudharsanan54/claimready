import authTest from '@convex-dev/auth/test'
import { convexTest } from 'convex-test'
import { ConvexError } from 'convex/values'
import { api, components } from '../convex/_generated/api'
import type { Id } from '../convex/_generated/dataModel'
import schema from '../convex/schema'

process.env.SITE_URL = 'http://localhost:4173'
process.env.CONVEX_CLOUD_URL = 'http://127.0.0.1:3210'

export type Backend = ReturnType<typeof backend>

export function backend() {
  const t = convexTest(schema, import.meta.glob('../convex/**/*.ts'))
  authTest.registerCore(t)
  return t
}

/** Creates an account with a live session. */
export async function person(t: Backend) {
  const id = await t.run((ctx) => ctx.db.insert('users', {}))
  const tokens = await t.run((ctx) =>
    ctx.runMutation(components.auth.public._internal_dangerous_signIn, {
      claims: { method: 'google', profile: {} },
      accessTokenTtlSeconds: 60,
      refreshInactivityTimeoutSeconds: 3600,
      sessionMaxLifetimeSeconds: 3600,
      componentPath: 'authGoogle',
      userId: id,
    }),
  )
  const identity = authTest.sessionIdentity(tokens)
  return { id, session: identity.subject, as: t.withIdentity(identity) }
}

export const raghavan = {
  nickname: 'Appa, December',
  type: 'paid' as const,
  hospital: 'Thamarai General Hospital',
  insurer: 'Pallavam Health Cover',
  admittedOn: '2026-12-14',
  dischargedOn: '2026-12-18',
  daysToSend: 30,
}

export type Person = Awaited<ReturnType<typeof person>>
type Role = 'owner' | 'helper' | 'desk' | 'reviewer'

export const codeOf = (result: Promise<unknown>) =>
  result.then(
    () => 'ok',
    (e: unknown) => {
      if (!(e instanceof ConvexError)) throw e
      return (e.data as { code: string }).code
    },
  )

export function join(
  t: Backend,
  claimId: Id<'claims'>,
  who: Person,
  role: Role,
  endsAt: number | null = null,
  papers?: 'all' | Id<'papers'>[],
) {
  return t.run((ctx) =>
    ctx.db.insert('claimMembers', {
      claimId,
      userId: who.id,
      role,
      endsAt,
      papers,
    }),
  )
}

export async function claimWithOwner() {
  const t = backend()
  const owner = await person(t)
  const claimId = await owner.as.mutation(api.claims.create, raghavan)
  return { t, owner, claimId }
}

const start = (...bytes: number[]) =>
  new Uint8Array([...bytes, ...Array<number>(20).fill(7)]).buffer
export const pdf = start(0x25, 0x50, 0x44, 0x46, 0x2d)
export const jpeg = start(0xff, 0xd8, 0xff)

/** The same claim, with a discharge summary added by the patient. */
export async function claimWithFile() {
  const made = await claimWithOwner()
  const { owner, claimId } = made
  const papers = await owner.as.query(api.papers.list, { claimId })
  const paperId = papers.find((p) => p.title.startsWith('Discharge'))!.id
  await owner.as.action(api.files.add, {
    claimId,
    paperId,
    name: 'summary.pdf',
    bytes: pdf,
  })
  const file = await made.t.run((ctx) => ctx.db.query('files').first())
  return { ...made, paperId, fileId: file!._id }
}
