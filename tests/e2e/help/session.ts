import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { Page } from '@playwright/test'

const backend = 'http://127.0.0.1:3210'

// Uses the local backend's admin key, so it can't sign anyone in elsewhere.
export async function run<T>(name: string, args: object, ...flags: string[]) {
  const { stdout } = await promisify(execFile)('npx', [
    'convex',
    'run',
    ...flags,
    name,
    JSON.stringify(args),
  ])
  return JSON.parse(stdout.trim() || 'null') as T
}

/** Signs in a new invented person without going to Google. */
export async function signIn(page: Page) {
  const profile = { id: crypto.randomUUID(), emailVerified: true }
  const claims = { method: 'google', profile }
  const userId = await run<string>('users:createUser', {
    method: { name: 'google', profile },
  })
  const tokens = await run<Record<string, unknown>>(
    'public:_internal_dangerous_signIn',
    {
      claims,
      userId,
      componentPath: 'authGoogle',
      accessTokenTtlSeconds: 60,
      refreshInactivityTimeoutSeconds: 3600,
      sessionMaxLifetimeSeconds: 3600,
    },
    '--component',
    'auth',
  )
  await page.addInitScript(
    ([suffix, access, refresh]) => {
      if (sessionStorage.getItem('signed-in-by-test')) return
      sessionStorage.setItem('signed-in-by-test', '1')
      localStorage.setItem(`__convexAuthJWT_${suffix}`, access)
      localStorage.setItem(`__convexAuthRefreshToken_${suffix}`, refresh)
    },
    [
      backend.replace(/[^a-zA-Z0-9]/g, ''),
      String(tokens.accessToken),
      String(tokens.refreshToken),
    ],
  )
}
