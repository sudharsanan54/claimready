import {
  paginationOptsValidator,
  paginationResultValidator,
} from 'convex/server'
import { ConvexError, v } from 'convex/values'
import { memberOf, openFor } from './lib/access'
import {
  claimMutation,
  claimQuery,
  userMutation,
  userQuery,
} from './lib/functions'
import { checkNewClaim } from './lib/newClaim'
import { startPapers } from './papers'
import schema, { claimType, role } from './schema'

// Enough for a demonstration, and it stops one account filling the free plan.
const MOST_CLAIMS = 20

export const create = userMutation({
  args: {
    nickname: v.string(),
    type: claimType,
    hospital: v.string(),
    insurer: v.string(),
    admittedOn: v.string(),
    dischargedOn: v.union(v.string(), v.null()),
    daysToSend: v.union(v.number(), v.null()),
  },
  returns: v.id('claims'),
  handler: async (ctx, args) => {
    const fields = checkNewClaim(args, Date.now())
    if (Object.keys(fields).length > 0)
      throw new ConvexError({ code: 'invalid', fields })
    const mine = await ctx.db
      .query('claimMembers')
      .withIndex('by_userId', (q) => q.eq('userId', ctx.userId))
      .take(MOST_CLAIMS)
    if (mine.length === MOST_CLAIMS)
      throw new ConvexError({ code: 'too_many_claims', most: MOST_CLAIMS })

    const claimId = await ctx.db.insert('claims', {
      ...args,
      nickname: args.nickname.trim(),
      hospital: args.hospital.trim(),
      insurer: args.insurer.trim(),
      state: 'collecting',
    })
    const memberId = await ctx.db.insert('claimMembers', {
      claimId,
      userId: ctx.userId,
      role: 'owner',
      endsAt: null,
    })
    await startPapers(ctx, claimId)
    const member = await ctx.db.get('claimMembers', memberId)
    await openFor(ctx, member!, 'created')
    return claimId
  },
})

/** Names and progress only, so listing claims is not a view of their contents. */
export const list = userQuery({
  args: {},
  returns: v.array(
    v.object({
      id: v.id('claims'),
      nickname: v.string(),
      state: schema.tables.claims.validator.fields.state,
      role,
    }),
  ),
  handler: async (ctx) => {
    const members = await ctx.db
      .query('claimMembers')
      .withIndex('by_userId', (q) => q.eq('userId', ctx.userId))
      .order('desc')
      .take(100)
    const now = Date.now()
    const claims = await Promise.all(
      members
        .filter((m) => m.endsAt === null || m.endsAt > now)
        .map(async (m) => {
          const claim = await ctx.db.get('claims', m.claimId)
          return (
            claim && {
              id: claim._id,
              nickname: claim.nickname,
              state: claim.state,
              role: m.role,
            }
          )
        }),
    )
    return claims.filter((claim) => claim !== null)
  },
})

/** Call before reading a claim. Writes a line in its history. */
export const open = userMutation({
  args: { claimId: v.string() },
  returns: v.null(),
  handler: async (ctx, { claimId }) => {
    const { claim, member } = await memberOf(ctx, ctx.userId, claimId)
    if (!claim.checklist) await startPapers(ctx, claim._id)
    await openFor(ctx, member, 'opened')
    return null
  },
})

/**
 * Keeps an open claim open while someone uses it. It needs a live pass, so it
 * can never bring back a claim that has closed.
 */
export const keepOpen = claimMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    await openFor(ctx, ctx.member, 'opened')
    return null
  },
})

export const get = claimQuery({
  args: {},
  returns: v.object({
    ...schema.tables.claims.validator.fields,
    role,
  }),
  handler: async (ctx) => {
    const { _id, _creationTime, ...claim } = ctx.claim
    return { ...claim, role: ctx.member.role }
  },
})

/** The patient sees everyone's visits. The desk and reviewers see their own. */
export const history = claimQuery({
  args: { paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(
    v.object({
      id: v.id('viewLog'),
      at: v.number(),
      you: v.boolean(),
      role,
      action: schema.tables.viewLog.validator.fields.action,
      paper: v.union(v.string(), v.null()),
    }),
  ),
  handler: async (ctx, { paginationOpts }) => {
    if (ctx.member.role === 'helper')
      throw new ConvexError({ code: 'not_allowed' })
    const lines =
      ctx.member.role === 'owner'
        ? ctx.db
            .query('viewLog')
            .withIndex('by_claimId', (q) => q.eq('claimId', ctx.claim._id))
        : ctx.db
            .query('viewLog')
            .withIndex('by_claimId_and_userId', (q) =>
              q.eq('claimId', ctx.claim._id).eq('userId', ctx.userId),
            )
    const result = await lines.order('desc').paginate({
      ...paginationOpts,
      numItems: Math.min(paginationOpts.numItems, 50),
    })
    return {
      ...result,
      page: result.page.map((line) => ({
        id: line._id,
        at: line._creationTime,
        you: line.userId === ctx.userId,
        role: line.role,
        action: line.action,
        paper: line.paper ?? null,
      })),
    }
  },
})
