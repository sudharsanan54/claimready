import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** Collects errors the browser reports. Call before opening the page. */
export function watch(page: Page) {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text())
  })
  return problems
}

export async function looksRight(page: Page) {
  const wider = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  )
  expect(wider, 'page scrolls sideways').toBeLessThanOrEqual(0)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([])
}

/** Adds an invented claim through the form, and waits until it is open. */
export async function addClaim(page: Page) {
  await page.goto('/claims/new')
  await page.getByLabel('A name for this claim').fill('Appa, December')
  await page
    .getByLabel('Hospital', { exact: true })
    .fill('Thamarai General Hospital')
  await page.getByLabel('Insurance company').fill('Pallavam Health Cover')
  await page.getByLabel('Day they went into hospital').fill('2026-12-14')
  await page.getByLabel('Day they came home').fill('2026-12-18')
  await page.getByRole('button', { name: 'Save this claim' }).click()
  await expect(page.getByText('You are here')).toBeVisible()
}
