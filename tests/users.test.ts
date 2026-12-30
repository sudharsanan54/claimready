import { ConvexError } from 'convex/values'
import { expect, test } from 'vitest'
import { api, components, internal } from '../convex/_generated/api'
import { backend, person } from './backend'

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
