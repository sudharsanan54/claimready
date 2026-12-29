import authTest from '@convex-dev/auth/test'
import { convexTest } from 'convex-test'
import { ConvexError } from 'convex/values'
import { expect, test } from 'vitest'
import { api, components, internal } from '../convex/_generated/api'
import schema from '../convex/schema'

process.env.SITE_URL = 'http://localhost:4173'
process.env.CONVEX_CLOUD_URL = 'http://127.0.0.1:3210'

function backend() {
  const t = convexTest(schema, import.meta.glob('../convex/**/*.ts'))
  authTest.registerCore(t)
  return t
}

/** Creates an account with a live session. */
async function person(t: ReturnType<typeof backend>) {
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

test('someone signed out is refused', async () => {
  const problem = await backend()
    .query(api.users.me)
    .catch((e: unknown) => e)
  expect(problem).toBeInstanceOf(ConvexError)
  expect((problem as ConvexError<{ code: string }>).data).toEqual({
    code: 'signed_out',
  })
})

test('someone signed in sees their own account, not another', async () => {
  const t = backend()
  const meera = await person(t)
  const farida = await person(t)
  expect(await meera.as.query(api.users.me)).toEqual({ id: meera.id })
  expect(await farida.as.query(api.users.me)).toEqual({ id: farida.id })
})

test('access stops as soon as the session ends', async () => {
  const t = backend()
  const meera = await person(t)
  await t.run((ctx) =>
    ctx.runMutation(components.auth.public.revokeSessions, {
      sessionIds: [meera.session],
    }),
  )
  await expect(meera.as.query(api.users.me)).rejects.toThrow('signed_out')
})

test('a new account keeps no Google details in our table', async () => {
  const t = backend()
  const id = await t.mutation(internal.users.createUser, {
    method: {
      name: 'google',
      profile: {
        id: '1',
        email: 'meera@example.com',
        emailVerified: true,
        name: 'Meera',
      },
    },
  })
  const row = await t.run((ctx) => ctx.db.get('users', id))
  expect(Object.keys(row!).sort()).toEqual(['_creationTime', '_id'])
})
