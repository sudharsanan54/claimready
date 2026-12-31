import { ConvexError, v } from 'convex/values'
import type { Id } from './_generated/dataModel'
import type { MutationCtx, QueryCtx } from './_generated/server'
import { mayOpen, mustBeAbleToAdd, notFound } from './lib/access'
import { checklist, items, places } from './lib/checklist'
import { claimMutation, claimQuery } from './lib/functions'
import { fileType, paperStatus, place } from './schema'

const MOST_PAPERS = 40

/** Gives a claim the usual papers for its type. */
export async function startPapers(ctx: MutationCtx, claimId: Id<'claims'>) {
  const claim = await ctx.db.get('claims', claimId)
  if (!claim) return
  for (const item of items)
    if (item.types.includes(claim.type))
      await ctx.db.insert('papers', {
        claimId,
        item: item.key,
        title: item.title,
        place: item.place,
        status: 'needed',
        reason: null,
      })
  await ctx.db.patch('claims', claimId, { checklist: checklist.version })
}

/** A paper of this claim. One from another claim is "not found". */
export async function paperOf(
  ctx: QueryCtx | MutationCtx,
  claimId: Id<'claims'>,
  paperId: Id<'papers'>,
) {
  const paper = await ctx.db.get('papers', paperId)
  if (!paper || paper.claimId !== claimId) throw notFound()
  return paper
}

export const list = claimQuery({
  args: {},
  returns: v.array(
    v.object({
      id: v.id('papers'),
      title: v.string(),
      why: v.union(v.string(), v.null()),
      say: v.union(v.string(), v.null()),
      place,
      status: paperStatus,
      reason: v.union(v.string(), v.null()),
      files: v.array(
        v.object({
          id: v.id('files'),
          name: v.string(),
          type: fileType,
          size: v.number(),
          mine: v.boolean(),
        }),
      ),
      // Files this person may not open, so they know to ask.
      hidden: v.number(),
    }),
  ),
  handler: async (ctx) => {
    const papers = await ctx.db
      .query('papers')
      .withIndex('by_claimId', (q) => q.eq('claimId', ctx.claim._id))
      .take(MOST_PAPERS)
    const files = await ctx.db
      .query('files')
      .withIndex('by_claimId', (q) => q.eq('claimId', ctx.claim._id))
      .take(100)
    return papers
      .sort((a, b) => places.indexOf(a.place) - places.indexOf(b.place))
      .map((paper) => {
        const item = items.find(({ key }) => key === paper.item)
        const all = files.filter((file) => file.paperId === paper._id)
        const seen = all.filter((file) => mayOpen(ctx.member, file))
        return {
          id: paper._id,
          title: paper.title,
          why: item?.why ?? null,
          say: item?.say ?? null,
          place: paper.place,
          status: paper.status,
          reason: paper.reason,
          files: seen.map((file) => ({
            id: file._id,
            name: file.name,
            type: file.type,
            size: file.size,
            mine: file.addedBy === ctx.userId,
          })),
          hidden: all.length - seen.length,
        }
      })
  },
})

export const setStatus = claimMutation({
  args: {
    paperId: v.id('papers'),
    status: paperStatus,
    reason: v.union(v.string(), v.null()),
  },
  returns: v.null(),
  handler: async (ctx, { paperId, status, reason }) => {
    mustBeAbleToAdd(ctx.member)
    await paperOf(ctx, ctx.claim._id, paperId)
    const needsReason = status === 'notNeeded' || status === 'rejected'
    const words = needsReason ? (reason ?? '').trim() : null
    if (words !== null && (words.length === 0 || words.length > 200))
      throw new ConvexError({ code: 'invalid' })
    await ctx.db.patch('papers', paperId, { status, reason: words })
    return null
  },
})

export const addExtra = claimMutation({
  args: { title: v.string(), place },
  returns: v.id('papers'),
  handler: async (ctx, args) => {
    mustBeAbleToAdd(ctx.member)
    const title = args.title.trim()
    if (title.length === 0 || title.length > 80)
      throw new ConvexError({ code: 'invalid' })
    const papers = await ctx.db
      .query('papers')
      .withIndex('by_claimId', (q) => q.eq('claimId', ctx.claim._id))
      .take(MOST_PAPERS)
    if (papers.length === MOST_PAPERS)
      throw new ConvexError({ code: 'too_many_papers' })
    return ctx.db.insert('papers', {
      claimId: ctx.claim._id,
      item: null,
      title,
      place: args.place,
      status: 'needed',
      reason: null,
    })
  },
})
