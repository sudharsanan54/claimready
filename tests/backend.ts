import authTest from '@convex-dev/auth/test'
import { convexTest } from 'convex-test'
import { components } from '../convex/_generated/api'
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
