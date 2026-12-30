import type { FunctionReturnType } from 'convex/server'
import { ConvexError } from 'convex/values'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { api } from '../convex/_generated/api'
import type { Id } from '../convex/_generated/dataModel'
import { checkNewClaim, isRealDay, todayInIndia } from '../convex/lib/newClaim'
import { backend, person, type Backend } from './backend'

const NOW = Date.UTC(2026, 11, 30, 6)
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})
afterEach(() => vi.useRealTimers())
const wait = (minutes: number) => vi.setSystemTime(Date.now() + minutes * 6e4)

const raghavan = {
  nickname: 'Appa, December',
  type: 'paid' as const,
  hospital: 'Thamarai General Hospital',
  insurer: 'Pallavam Health Cover',
  admittedOn: '2026-12-14',
  dischargedOn: '2026-12-18',
  daysToSend: 30,
}

type Person = Awaited<ReturnType<typeof person>>
type Role = 'owner' | 'helper' | 'desk' | 'reviewer'

const codeOf = (result: Promise<unknown>) =>
  result.then(
    () => 'ok',
    (e: unknown) => {
      if (!(e instanceof ConvexError)) throw e
      return (e.data as { code: string }).code
    },
  )

function join(
  t: Backend,
  claimId: Id<'claims'>,
  who: Person,
  role: Role,
  endsAt: number | null = null,
) {
  return t.run((ctx) =>
    ctx.db.insert('claimMembers', { claimId, userId: who.id, role, endsAt }),
  )
}

async function claimWithOwner() {
  const t = backend()
  const owner = await person(t)
  const claimId = await owner.as.mutation(api.claims.create, raghavan)
  return { t, owner, claimId }
}

const firstPage = { paginationOpts: { numItems: 50, cursor: null } }
// Every function that reads or changes one claim. A test below fails if a new
// one is missing here.
const claimFunctions = {
  get: (who: Pick<Person, 'as'>, claimId: string) =>
    who.as.query(api.claims.get, { claimId }),
  history: (who: Pick<Person, 'as'>, claimId: string) =>
    who.as.query(api.claims.history, { claimId, ...firstPage }),
}
const everyAnswer = async (who: Pick<Person, 'as'>, claimId: string) =>
  Object.fromEntries(
    await Promise.all(
      Object.entries(claimFunctions).map(async ([name, call]) => [
        name,
        await codeOf(call(who, claimId)),
      ]),
    ),
  )
const all = (code: string) =>
  Object.fromEntries(Object.keys(claimFunctions).map((name) => [name, code]))

describe('who can read a claim', () => {
  test('the list above covers every claim function', () => {
    const files = import.meta.glob<string>('../convex/*.ts', {
      query: '?raw',
      import: 'default',
      eager: true,
    })
    const names = Object.values(files).flatMap((code) =>
      [...code.matchAll(/export const (\w+) = claim(?:Query|Mutation)\(/g)].map(
        (match) => match[1],
      ),
    )
    expect(names.sort()).toEqual(Object.keys(claimFunctions).sort())
  })

  test.each([
    ['owner', { get: 'ok', history: 'ok' }],
    ['helper', { get: 'ok', history: 'not_allowed' }],
    ['desk', { get: 'ok', history: 'ok' }],
    ['reviewer', { get: 'ok', history: 'ok' }],
  ] as const)('%s, after opening it', async (role, answers) => {
    const { t, owner, claimId } = await claimWithOwner()
    let who = owner
    if (role !== 'owner') {
      who = await person(t)
      await join(t, claimId, who, role)
      await who.as.mutation(api.claims.open, { claimId })
    }
    expect(await everyAnswer(who, claimId)).toEqual(answers)
  })

  test('a stranger cannot open it, or learn that it exists', async () => {
    const { t, claimId } = await claimWithOwner()
    const stranger = await person(t)
    const open = (id: string) =>
      codeOf(stranger.as.mutation(api.claims.open, { claimId: id }))
    expect(await open(claimId)).toBe('not_found')
    expect(await open('made-up')).toBe('not_found')
    expect(await open(stranger.id)).toBe('not_found')
    expect(await everyAnswer(stranger, claimId)).toEqual(all('not_found'))
    expect(await everyAnswer(stranger, 'made-up')).toEqual(all('not_found'))
    expect(await stranger.as.query(api.claims.list)).toEqual([])
  })

  test('someone signed out gets nothing', async () => {
    const { t, claimId } = await claimWithOwner()
    expect(await everyAnswer({ as: t as never }, claimId)).toEqual(
      all('signed_out'),
    )
    expect(await codeOf(t.mutation(api.claims.open, { claimId }))).toBe(
      'signed_out',
    )
  })

  test('a member who has not opened it cannot read it', async () => {
    const { t, claimId } = await claimWithOwner()
    const helper = await person(t)
    await join(t, claimId, helper, 'helper')
    expect(await everyAnswer(helper, claimId)).toEqual(all('not_found'))
  })

  test('a pass for one claim does not open another', async () => {
    const { t, claimId } = await claimWithOwner()
    const other = await person(t)
    await other.as.mutation(api.claims.create, raghavan)
    expect(await everyAnswer(other, claimId)).toEqual(all('not_found'))
  })

  test('removing someone stops them at once, even with a live pass', async () => {
    const { t, claimId } = await claimWithOwner()
    const helper = await person(t)
    const memberId = await join(t, claimId, helper, 'helper')
    await helper.as.mutation(api.claims.open, { claimId })
    await t.run((ctx) => ctx.db.delete('claimMembers', memberId))
    expect(await everyAnswer(helper, claimId)).toEqual(all('not_found'))
    expect(await helper.as.query(api.claims.list)).toEqual([])
  })

  test('access with an end date stops on time, and the pass with it', async () => {
    const { t, claimId } = await claimWithOwner()
    const reviewer = await person(t)
    await join(t, claimId, reviewer, 'reviewer', Date.now() + 3 * 6e4)
    await reviewer.as.mutation(api.claims.open, { claimId })
    const passes = await t.run((ctx) => ctx.db.query('openPasses').collect())
    expect(passes.find((p) => p.userId === reviewer.id)?.expiresAt).toBe(
      Date.now() + 3 * 6e4,
    )
    wait(3)
    expect(await everyAnswer(reviewer, claimId)).toEqual(all('not_found'))
    expect(
      await codeOf(reviewer.as.mutation(api.claims.open, { claimId })),
    ).toBe('not_found')
    expect(await reviewer.as.query(api.claims.list)).toEqual([])
  })
})

describe('the view history', () => {
  type Line = FunctionReturnType<typeof api.claims.history>['page'][number]
  const read = async (who: Person, claimId: string) =>
    (await claimFunctions.history(who, claimId)).page.map(
      ({ you, role, action }: Line) => ({ you, role, action }),
    )

  test('the patient sees every visit, newest first', async () => {
    const { t, owner, claimId } = await claimWithOwner()
    const desk = await person(t)
    await join(t, claimId, desk, 'desk')
    wait(1)
    await desk.as.mutation(api.claims.open, { claimId })
    expect(await read(owner, claimId)).toEqual([
      { you: false, role: 'desk', action: 'opened' },
      { you: true, role: 'owner', action: 'created' },
    ])
    expect(await read(desk, claimId)).toEqual([
      { you: true, role: 'desk', action: 'opened' },
    ])
  })

  test('staying on the page is one visit, coming back later is another', async () => {
    const { owner, claimId } = await claimWithOwner()
    for (let i = 0; i < 4; i++) {
      wait(8)
      await owner.as.mutation(api.claims.open, { claimId })
    }
    expect(await read(owner, claimId)).toHaveLength(1)
    wait(10)
    expect(await everyAnswer(owner, claimId)).toEqual(all('not_found'))
    await owner.as.mutation(api.claims.open, { claimId })
    expect(await read(owner, claimId)).toHaveLength(2)
  })

  test('passes are removed when they end, not before', async () => {
    const { t, owner, claimId } = await claimWithOwner()
    const count = () =>
      t.run(async (ctx) => (await ctx.db.query('openPasses').collect()).length)
    vi.advanceTimersByTime(8 * 6e4)
    await owner.as.mutation(api.claims.open, { claimId })
    vi.advanceTimersByTime(3 * 6e4)
    await t.finishInProgressScheduledFunctions()
    expect(await count()).toBe(1)
    vi.advanceTimersByTime(8 * 6e4)
    await t.finishInProgressScheduledFunctions()
    expect(await count()).toBe(0)
  })
})

describe('adding a claim', () => {
  test('makes the person its patient, and lists only names and progress', async () => {
    const { owner, claimId } = await claimWithOwner()
    expect(await owner.as.query(api.claims.list)).toEqual([
      {
        id: claimId,
        nickname: 'Appa, December',
        state: 'collecting',
        role: 'owner',
      },
    ])
  })

  test('the server checks the form again', async () => {
    const someone = await person(backend())
    const wrong = { ...raghavan, nickname: '  ', admittedOn: '2026-02-30' }
    const problem = await someone.as
      .mutation(api.claims.create, wrong)
      .catch(
        (e: ConvexError<{ code: string; fields: Record<string, string> }>) =>
          e.data,
      )
    expect(problem).toMatchObject({ code: 'invalid' })
    expect(Object.keys((problem as { fields: object }).fields).sort()).toEqual([
      'admittedOn',
      'nickname',
    ])
  })

  test('stops at 20 claims', async () => {
    const someone = await person(backend())
    for (let i = 0; i < 20; i++)
      await someone.as.mutation(api.claims.create, raghavan)
    expect(await codeOf(someone.as.mutation(api.claims.create, raghavan))).toBe(
      'too_many_claims',
    )
  })
})

describe('checks on the form', () => {
  const problems = (change: Partial<Parameters<typeof checkNewClaim>[0]>) =>
    Object.keys(checkNewClaim({ ...raghavan, ...change }, NOW))

  test('accepts a complete claim, and one with parts not known yet', () => {
    expect(problems({})).toEqual([])
    expect(problems({ dischargedOn: null, daysToSend: null })).toEqual([])
  })

  test('dates', () => {
    expect(isRealDay('2028-02-29')).toBe(true)
    expect(isRealDay('2026-02-29')).toBe(false)
    expect(isRealDay('14/12/2026')).toBe(false)
    expect(problems({ dischargedOn: '2026-12-13' })).toEqual(['dischargedOn'])
    expect(problems({ dischargedOn: '2026-12-31' })).toEqual(['dischargedOn'])
    const planned = { admittedOn: '2027-01-05', dischargedOn: null }
    expect(problems(planned)).toEqual(['admittedOn'])
    expect(problems({ ...planned, type: 'cashless' })).toEqual([])
  })

  test('today is the day in India, not in London', () => {
    expect(todayInIndia(Date.UTC(2026, 11, 30, 18, 29))).toBe('2026-12-30')
    expect(todayInIndia(Date.UTC(2026, 11, 30, 18, 30))).toBe('2026-12-31')
  })

  test('days to send', () => {
    for (const daysToSend of [0, 366, 1.5, NaN])
      expect(problems({ daysToSend })).toEqual(['daysToSend'])
  })
})
