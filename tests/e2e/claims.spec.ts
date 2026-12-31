import { expect, test } from '@playwright/test'
import { looksRight, watch } from './help/page'
import { signIn } from './help/session'

test.skip(!!process.env.SITE_URL, 'Needs the local backend to sign people in')

test('add a claim, open it, and see who has looked', async ({
  page,
  browser,
}) => {
  const problems = watch(page)
  await signIn(page)
  await page.goto('/claims')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Next: add your first claim',
  )
  await looksRight(page)
  await page.getByRole('link', { name: 'Add a claim' }).click()

  // An empty form says what is missing, and puts the cursor there.
  await page.getByRole('button', { name: 'Save this claim' }).click()
  await expect(page.getByLabel('A name for this claim')).toBeFocused()
  await expect(page.getByText('Fill this in.')).toHaveCount(3)
  await looksRight(page)

  await page.getByLabel('A name for this claim').fill('Appa, December')
  await page
    .getByLabel('Hospital', { exact: true })
    .fill('Thamarai General Hospital')
  await page.getByLabel('Insurance company').fill('Pallavam Health Cover')
  await page.getByLabel('Day they went into hospital').fill('2026-12-14')
  await page.getByLabel('Day they came home').fill('2026-12-18')
  await page.getByLabel('Days your policy gives you').fill('30')
  await page.getByRole('button', { name: 'Save this claim' }).click()

  await expect(page.getByText('You are here')).toBeVisible()
  await expect(
    page.getByText(
      '14 December 2026 to 18 December 2026. Thamarai General Hospital.',
    ),
  ).toBeVisible()
  expect(await page.title()).toBe('Claim | ClaimReady')
  await looksRight(page)

  // The address works on its own, and arrow keys move round the tabs.
  await page.reload()
  await page.getByRole('tab', { name: 'Next step' }).press('ArrowLeft')
  await expect(page.getByRole('tab', { name: 'Who can see' })).toBeFocused()
  await expect(page.getByText('You added this claim')).toBeVisible()
  await looksRight(page)

  // Someone else with the address learns nothing.
  const other = await browser.newPage()
  await signIn(other)
  await other.goto(page.url())
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(
    'We can’t find this claim',
  )
  await expect(other.getByText('Thamarai')).toHaveCount(0)
  await other.close()

  await page.getByRole('link', { name: 'Your claims' }).click()
  await expect(page.getByRole('link', { name: 'Appa, December' })).toBeVisible()
  await looksRight(page)

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Sign in to see your claims',
  )
  expect(problems).toEqual([])
})
