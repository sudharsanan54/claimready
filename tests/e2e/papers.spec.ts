import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { addClaim, looksRight, watch } from './help/page'
import { signIn } from './help/session'

test.skip(!!process.env.SITE_URL, 'Needs the local backend to sign people in')

/** A photo like a phone makes, with a hidden note of where it was taken. */
async function phonePhoto(page: Page) {
  const plain = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 3000
    canvas.height = 1500
    const paint = canvas.getContext('2d')!
    paint.fillStyle = '#d9cdb4'
    paint.fillRect(0, 0, 3000, 1500)
    return canvas.toDataURL('image/jpeg').split(',')[1]
  })
  const jpg = Buffer.from(plain, 'base64')
  const note = Buffer.from('Exif\0\0GPS 10.7905 N 78.7047 E')
  const size = Buffer.alloc(2)
  size.writeUInt16BE(note.length + 2)
  return Buffer.concat([
    jpg.subarray(0, 2),
    Buffer.from([0xff, 0xe1]),
    size,
    note,
    jpg.subarray(2),
  ])
}

test('collect papers, add files, and open them again', async ({ page }) => {
  const problems = watch(page)
  await signIn(page)
  await addClaim(page)
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toHaveText('Next: get the claim form, signed')
  await page.getByRole('button', { name: 'See the papers' }).click()
  await expect(page.getByRole('tab', { name: 'Papers' })).toBeFocused()
  await expect(heading).toHaveText('9 papers still to get')
  await looksRight(page)

  // Ticking, and the words to say.
  await page.getByLabel('Claim form, signed', { exact: true }).check()
  await expect(heading).toHaveText('8 papers still to get')
  const bill = page
    .getByRole('listitem')
    .filter({ hasText: 'Final bill with every charge listed' })
  await bill.getByText('What to say').click()
  await expect(bill.getByText('lists every charge, with')).toBeVisible()

  // Not needed must have a reason, and leaves the count.
  const operation = page
    .getByRole('listitem')
    .filter({ hasText: 'Operation notes' })
  await operation.getByText('Not needed, or sent back?').click()
  await operation.getByRole('button', { name: 'Not needed' }).click()
  await expect(operation.getByText('Write a few words first')).toBeVisible()
  await looksRight(page)
  await operation.getByLabel('Why?').fill('There was no operation')
  await operation.getByRole('button', { name: 'Not needed' }).click()
  await expect(
    operation.getByText('Not needed: There was no operation'),
  ).toBeVisible()
  await expect(page.getByText('1 of 8 ready')).toBeVisible()

  // A photo loses its hidden location before it is sent.
  const photo = await phonePhoto(page)
  expect(photo.includes('GPS')).toBe(true)
  await bill.getByLabel('Add a photo or PDF').setInputFiles({
    name: 'bill.jpeg',
    mimeType: 'image/jpeg',
    buffer: photo,
  })
  await expect(bill.getByText('Ready', { exact: true })).toBeVisible()
  await bill.getByRole('button', { name: 'Open bill.jpg' }).click()
  const picture = page.getByRole('img', { name: 'Photo of bill.jpg' })
  await expect(picture).toBeVisible()
  expect(
    await picture.evaluate((img: HTMLImageElement) => [
      img.naturalWidth,
      img.naturalHeight,
    ]),
  ).toEqual([2400, 1200])
  await looksRight(page)
  const saving = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save a copy' }).click()
  const saved = await readFile(await (await saving).path())
  expect(saved.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]))
  expect(saved.includes('Exif')).toBe(false)
  expect(saved.includes('GPS')).toBe(false)
  await page.keyboard.press('Escape')
  await expect(picture).toBeHidden()

  // The sample PDF goes in and comes back the same.
  const pdf = await readFile('public/sample-discharge-summary.pdf')
  const summary = page
    .getByRole('listitem')
    .filter({ hasText: 'Discharge summary, signed' })
  await summary.getByLabel('Add a photo or PDF').setInputFiles({
    name: 'summary.pdf',
    mimeType: 'application/pdf',
    buffer: pdf,
  })
  const pdfSaving = page.waitForEvent('download')
  await summary.getByRole('button', { name: 'Save summary.pdf' }).click()
  const pdfSaved = await pdfSaving
  expect(pdfSaved.suggestedFilename()).toBe('summary.pdf')
  expect((await readFile(await pdfSaved.path())).equals(pdf)).toBe(true)

  // Something that is not a paper is refused in plain words.
  await summary.getByLabel('Add a photo or PDF').setInputFiles({
    name: 'page.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('<script>alert(1)</script>'),
  })
  await expect(summary.getByText('That isn’t a PDF, JPG or PNG')).toBeVisible()

  page.once('dialog', (dialog) => void dialog.accept())
  await summary.getByRole('button', { name: 'Remove summary.pdf' }).click()
  await expect(summary.getByText('summary.pdf')).toHaveCount(0)

  // One the insurer asked for.
  await page.getByLabel('Name of the paper').fill('Implant sticker')
  await page.getByLabel('Where to ask').selectOption('At the ward')
  await page.getByRole('button', { name: 'Add it to the list' }).click()
  await expect(
    page.getByLabel('Implant sticker', { exact: true }),
  ).toBeVisible()
  await looksRight(page)

  await page.getByRole('tab', { name: 'Who can see' }).click()
  for (const line of [
    'You added a file: Final bill with every charge listed',
    'You opened a file: Final bill with every charge listed',
    'You removed a file: Discharge summary, signed and stamped',
  ])
    await expect(page.getByText(line)).toBeVisible()
  // The refused file is reported by the browser as a failed request, nothing else.
  expect(problems.filter((text) => !text.includes('wrong_kind'))).toEqual([])
})
