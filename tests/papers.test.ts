import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { api, internal } from '../convex/_generated/api'
import { items, places } from '../convex/lib/checklist'
import { kindOf, MOST_BYTES, safeName } from '../convex/lib/fileKind'
import {
  backend,
  claimWithFile,
  claimWithOwner,
  codeOf,
  join,
  jpeg,
  pdf,
  person,
  raghavan,
  type Person,
} from './backend'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(Date.UTC(2026, 11, 31, 6))
})
afterEach(() => vi.useRealTimers())

const papersOf = (who: Person, claimId: string) =>
  who.as.query(api.papers.list, { claimId })

/** Someone with this role, who has opened the claim. */
async function guest(
  claim: Awaited<ReturnType<typeof claimWithFile>>,
  role: 'helper' | 'desk' | 'reviewer',
  papers?: 'all' | (typeof claim.paperId)[],
) {
  const who = await person(claim.t)
  await join(claim.t, claim.claimId, who, role, null, papers)
  await who.as.mutation(api.claims.open, { claimId: claim.claimId })
  return who
}

describe('the checklist', () => {
  test('depends on how the claim is paid, in walking order', async () => {
    const someone = await person(backend())
    const titles: Record<string, string[]> = {}
    for (const type of ['paid', 'cashless', 'accident'] as const) {
      const claimId = await someone.as.mutation(api.claims.create, {
        ...raghavan,
        type,
      })
      const papers = await papersOf(someone, claimId)
      titles[type] = papers.map((paper) => paper.title)
      const order = papers.map((paper) => places.indexOf(paper.place))
      expect(order).toEqual([...order].sort((a, b) => a - b))
      expect(papers.every((paper) => paper.status === 'needed')).toBe(true)
    }
    expect(titles.paid).toHaveLength(9)
    expect(titles.cashless).toEqual([
      'Photo ID and policy card',
      'Pre-authorisation form',
      'Discharge summary, signed and stamped',
      'Test reports and scans',
    ])
    expect(titles.accident).toContain('Police report or accident record')
    expect(new Set(items.map(({ key }) => key)).size).toBe(items.length)
  })

  test('a claim from before the checklist gets one when opened, once', async () => {
    const { t, owner, claimId } = await claimWithOwner()
    await t.run(async (ctx) => {
      for (const paper of await ctx.db.query('papers').collect())
        await ctx.db.delete('papers', paper._id)
      await ctx.db.patch('claims', claimId, { checklist: undefined })
    })
    await owner.as.mutation(api.claims.open, { claimId })
    await owner.as.mutation(api.claims.open, { claimId })
    expect(await papersOf(owner, claimId)).toHaveLength(9)
  })

  test('not needed and sent back must say why, and ready clears it', async () => {
    const { owner, claimId, paperId } = await claimWithFile()
    const set = (
      status: 'ready' | 'notNeeded' | 'rejected',
      reason: string | null,
    ) =>
      codeOf(
        owner.as.mutation(api.papers.setStatus, {
          claimId,
          paperId,
          status,
          reason,
        }),
      )
    const now = async () =>
      (await papersOf(owner, claimId)).find((paper) => paper.id === paperId)
    expect(await set('notNeeded', null)).toBe('invalid')
    expect(await set('rejected', '  ')).toBe('invalid')
    expect(await set('rejected', 'x'.repeat(201))).toBe('invalid')
    expect(await set('rejected', ' No stamp ')).toBe('ok')
    expect(await now()).toMatchObject({
      status: 'rejected',
      reason: 'No stamp',
    })
    expect(await set('ready', 'left over')).toBe('ok')
    expect(await now()).toMatchObject({ status: 'ready', reason: null })
  })

  test('extra papers can be added, up to 40 in all', async () => {
    const { owner, claimId } = await claimWithOwner()
    const add = (title: string) =>
      codeOf(
        owner.as.mutation(api.papers.addExtra, {
          claimId,
          title,
          place: 'elsewhere',
        }),
      )
    expect(await add(' ')).toBe('invalid')
    for (let i = 0; i < 31; i++) expect(await add(`Paper ${i}`)).toBe('ok')
    expect(await add('One more')).toBe('too_many_papers')
  })
})

describe('files', () => {
  test('a file makes its paper ready, and opens exactly as it was', async () => {
    const { owner, claimId, paperId, fileId } = await claimWithFile()
    const paper = (await papersOf(owner, claimId)).find((p) => p.id === paperId)
    expect(paper).toMatchObject({
      status: 'ready',
      files: [{ name: 'summary.pdf', type: 'application/pdf', mine: true }],
    })
    const opened = await owner.as.action(api.files.view, { claimId, fileId })
    expect(new Uint8Array(opened.bytes)).toEqual(new Uint8Array(pdf))
  })

  test('the history names each file added, opened and removed', async () => {
    const { owner, claimId, fileId } = await claimWithFile()
    await owner.as.action(api.files.view, { claimId, fileId })
    await owner.as.mutation(api.files.remove, { claimId, fileId })
    const { page } = await owner.as.query(api.claims.history, {
      claimId,
      paginationOpts: { numItems: 50, cursor: null },
    })
    expect(page.map((line) => line.action)).toEqual([
      'removedFile',
      'openedFile',
      'addedFile',
      'created',
    ])
    expect(page[1].paper).toBe('Discharge summary, signed and stamped')
  })

  test.each(['helper', 'desk', 'reviewer'] as const)(
    '%s sees only files shown to them',
    async (role) => {
      const claim = await claimWithFile()
      const { claimId, paperId, fileId } = claim
      const inList = async (who: Person) => {
        const paper = (await papersOf(who, claimId)).find(
          (p) => p.id === paperId,
        )!
        return { files: paper.files.length, hidden: paper.hidden }
      }
      const open = (who: Person) =>
        codeOf(who.as.action(api.files.view, { claimId, fileId }))

      const outside = await guest(claim, role)
      expect(await inList(outside)).toEqual({ files: 0, hidden: 1 })
      expect(await open(outside)).toBe('not_found')

      const other = (await papersOf(claim.owner, claimId))[0].id
      const elsewhere = await guest(claim, role, [other])
      expect(await open(elsewhere)).toBe('not_found')

      for (const papers of ['all' as const, [paperId]]) {
        const shown = await guest(claim, role, papers)
        expect(await inList(shown)).toEqual({ files: 1, hidden: 0 })
        expect(await open(shown)).toBe('ok')
        expect(
          await codeOf(
            shown.as.mutation(api.files.remove, { claimId, fileId }),
          ),
        ).toBe('not_allowed')
      }
    },
  )

  test('the desk can open and remove what it added, and so can the patient', async () => {
    const claim = await claimWithFile()
    const { claimId, paperId } = claim
    const desk = await guest(claim, 'desk')
    for (const remover of [desk, claim.owner]) {
      await desk.as.action(api.files.add, {
        claimId,
        paperId,
        name: 'part-b.jpg',
        bytes: jpeg,
      })
      const fileId = (await papersOf(desk, claimId)).find(
        (p) => p.id === paperId,
      )!.files[0].id
      expect(
        await codeOf(desk.as.action(api.files.view, { claimId, fileId })),
      ).toBe('ok')
      expect(
        await codeOf(
          remover.as.mutation(api.files.remove, { claimId, fileId }),
        ),
      ).toBe('ok')
    }
  })

  test("another claim's papers and files are not found through your own", async () => {
    const claim = await claimWithFile()
    const thief = await person(claim.t)
    const claimId = await thief.as.mutation(api.claims.create, raghavan)
    const { paperId, fileId } = claim
    const answers = [
      thief.as.action(api.files.view, { claimId, fileId }),
      thief.as.mutation(api.files.remove, { claimId, fileId }),
      thief.as.action(api.files.add, {
        claimId,
        paperId,
        name: 'x',
        bytes: pdf,
      }),
      thief.as.mutation(api.papers.setStatus, {
        claimId,
        paperId,
        status: 'needed',
        reason: null,
      }),
    ]
    expect(await Promise.all(answers.map(codeOf))).toEqual(
      Array(4).fill('not_found'),
    )
  })

  test('a refused file is not left in storage', async () => {
    const claim = await claimWithFile()
    const stored = () =>
      claim.t.run(
        async (ctx) => (await ctx.db.system.query('_storage').collect()).length,
      )
    const add = (who: Person, bytes: ArrayBuffer) =>
      codeOf(
        who.as.action(api.files.add, {
          claimId: claim.claimId,
          paperId: claim.paperId,
          name: 'photo.jpg',
          bytes,
        }),
      )
    const page = new TextEncoder().encode('<script>alert(1)</script>')
    expect(await add(claim.owner, page.buffer)).toBe('wrong_kind')
    expect(await add(claim.owner, new ArrayBuffer(0))).toBe('wrong_kind')
    const large = new Uint8Array(MOST_BYTES + 1)
    large.set(new Uint8Array(jpeg))
    expect(await add(claim.owner, large.buffer)).toBe('too_big')
    expect(await add(await guest(claim, 'reviewer'), pdf)).toBe('not_allowed')
    expect(await stored()).toBe(1)

    for (let i = 1; i < 25; i++) expect(await add(claim.owner, pdf)).toBe('ok')
    expect(await add(claim.owner, pdf)).toBe('too_many_files')
    expect(await stored()).toBe(25)
  })

  test('one person can store 50 MB, and add or open 60 files a day', async () => {
    const { t, owner, claimId, paperId, fileId } = await claimWithFile()
    const add = () =>
      codeOf(
        owner.as.action(api.files.add, {
          claimId,
          paperId,
          name: 'a.pdf',
          bytes: pdf,
        }),
      )
    const open = () =>
      codeOf(owner.as.action(api.files.view, { claimId, fileId }))
    const size = 50 * 1024 * 1024 - pdf.byteLength
    await t.run((ctx) => ctx.db.patch('files', fileId, { size }))
    expect(await add()).toBe('ok')
    expect(await add()).toBe('too_much')

    for (let i = 0; i < 60; i++) expect(await open()).toBe('ok')
    expect(await open()).toBe('enough_today')
    vi.setSystemTime(Date.now() + 24 * 60 * 60 * 1000 + 6e4)
    await owner.as.mutation(api.claims.open, { claimId })
    expect(await open()).toBe('ok')
  })

  test('a paper is ready only while a file or a person says so', async () => {
    const { owner, claimId, paperId, fileId } = await claimWithFile()
    const paper = async () =>
      (await papersOf(owner, claimId)).find((p) => p.id === paperId)!
    await owner.as.action(api.files.add, {
      claimId,
      paperId,
      name: 'page-2.pdf',
      bytes: pdf,
    })
    await owner.as.mutation(api.files.remove, { claimId, fileId })
    expect((await paper()).status).toBe('ready')
    const last = (await paper()).files[0].id
    await owner.as.mutation(api.files.remove, { claimId, fileId: last })
    expect((await paper()).status).toBe('needed')
  })

  test('removing a file deletes what was stored', async () => {
    const { t, owner, claimId, fileId } = await claimWithFile()
    await owner.as.mutation(api.files.remove, { claimId, fileId })
    expect(
      await t.run((ctx) => ctx.db.system.query('_storage').collect()),
    ).toEqual([])
  })

  test('the daily clean-up removes only old files that no claim holds', async () => {
    const { t } = await claimWithFile()
    const store = () => t.run((ctx) => ctx.storage.store(new Blob(['lost'])))
    const left = () =>
      t.run(async (ctx) =>
        (await ctx.db.system.query('_storage').collect()).map((f) => f._id),
      )
    const lost = await store()
    vi.advanceTimersByTime(25 * 60 * 60 * 1000)
    const fresh = await store()
    await t.mutation(internal.files.sweep, { cursor: null })
    expect(await left()).toHaveLength(2)
    expect(await left()).not.toContain(lost)
    expect(await left()).toContain(fresh)
  })
})

test('a file is what its first bytes say, whatever its name', () => {
  expect(kindOf(pdf)).toBe('application/pdf')
  expect(kindOf(jpeg)).toBe('image/jpeg')
  expect(kindOf(new Uint8Array([0xff, 0xd8]).buffer)).toBe(null)
  expect(safeName('../..\\bill\u202efdp.exe')).toBe('..-..-billfdp.exe')
  expect(safeName('\u0000 ')).toBe('Paper')
})
