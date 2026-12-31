import { expect, test } from '@playwright/test'
import { addClaim } from './help/page'
import { run, signIn } from './help/session'

test.skip(!!process.env.SITE_URL, 'Needs the local backend to sign people in')

test('a closed claim stays closed until someone opens it', async ({ page }) => {
  await page.clock.install()
  await signIn(page)
  await addClaim(page)
  const claimId = page.url().split('/').at(-1)

  // What the server does when nobody has used the claim for 10 minutes.
  await run('passes:closeAll', { claimId })
  const closed = page.getByRole('heading', { name: 'This claim has closed' })
  await expect(closed).toBeVisible()
  await expect(page.getByText('Thamarai')).toHaveCount(0)

  // Someone passing by touches the page, and time goes on.
  await page.mouse.click(5, 300)
  await page.clock.fastForward('04:05')
  await page.waitForTimeout(1500)
  await expect(closed).toBeVisible()

  await page.getByRole('button', { name: 'Open it again' }).click()
  await expect(page.getByText('You are here')).toBeVisible()
})
