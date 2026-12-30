import { expect, test } from '@playwright/test'
import { looksRight, watch } from './help/page'

test('front page leads to sign-in, and Google gets the right address', async ({
  page,
}) => {
  const problems = watch(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Find the missing papers before the insurer does',
  )
  await looksRight(page)

  await page.getByRole('main').getByRole('link', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Sign in to see your claims',
  )
  await looksRight(page)

  // Stop at Google's door: tests never use a real Google account.
  let asked = ''
  await page.route('https://accounts.google.com/**', (route) => {
    asked = route.request().url()
    return route.fulfill({ body: 'Google' })
  })
  await page.getByRole('button', { name: 'Continue with Google' }).click()
  await page.waitForURL('https://accounts.google.com/**')
  const google = new URL(asked).searchParams
  expect(google.get('redirect_uri')).toMatch(/\/oauth\/google\/callback$/)
  expect(google.get('state')).toBeTruthy()
  expect(google.get('code_challenge_method')).toBe('S256')
  expect(problems).toEqual([])
})

test('signed-in page opens directly and is not in the built file', async ({
  page,
  request,
}) => {
  const problems = watch(page)
  expect(await (await request.get('/claims')).text()).not.toContain(
    'Continue with Google',
  )
  await page.goto('/claims')
  await expect(
    page.getByRole('button', { name: 'Continue with Google' }),
  ).toBeVisible()
  expect(problems).toEqual([])
})

test('says so when the connection is down', async ({ page }) => {
  await page.routeWebSocket(/\/api\/.*sync/, (socket) => socket.close())
  await page.goto('/claims')
  await expect(page.getByText('We can’t reach ClaimReady')).toBeVisible()
})

test('unknown address gets a real 404 page', async ({ page }) => {
  const response = await page.goto('/nothing-here')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'This page is not here',
  )
  await looksRight(page)
})

test('security headers are sent', async ({ request }) => {
  const headers = (await request.get('/claims')).headers()
  expect(headers['content-security-policy']).toContain("default-src 'none'")
  expect(headers['content-security-policy']).toMatch(
    /script-src 'self' 'sha256/,
  )
  expect(headers['content-security-policy']).not.toMatch(
    /script-src[^;]*unsafe/,
  )
  expect(headers['referrer-policy']).toBe('no-referrer')
  expect(headers['x-content-type-options']).toBe('nosniff')
})
