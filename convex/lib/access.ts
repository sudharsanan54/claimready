import { ConvexError } from 'convex/values'
import type { Doc, Id } from '../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../_generated/server'
import { internal } from '../_generated/api'

export const PASS_MS = 10 * 60 * 1000

// The same answer whether the claim is missing or belongs to someone else.
export const notFound = () => new ConvexError({ code: 'not_found' })

/** The claim and this person's place in it, or "not found". */
export async function memberOf(
  ctx: QueryCtx | MutationCtx,
  userId: Id<'users'>,
  rawClaimId: string,
) {
  const claimId = ctx.db.normalizeId('claims', rawClaimId)
  if (claimId === null) throw notFound()
  const member = await ctx.db
    .query('claimMembers')
    .withIndex('by_claimId_and_userId', (q) =>
      q.eq('claimId', claimId).eq('userId', userId),
    )
    .unique()
  if (!member || (member.endsAt !== null && member.endsAt <= Date.now()))
    throw notFound()
  const claim = await ctx.db.get('claims', claimId)
  if (!claim) throw notFound()
  return { claim, member }
}

function passOf(
  ctx: QueryCtx | MutationCtx,
  claimId: Id<'claims'>,
  userId: Id<'users'>,
) {
  return ctx.db
    .query('openPasses')
    .withIndex('by_claimId_and_userId', (q) =>
      q.eq('claimId', claimId).eq('userId', userId),
    )
    .unique()
}

export async function hasPass(
  ctx: QueryCtx | MutationCtx,
  claimId: Id<'claims'>,
  userId: Id<'users'>,
) {
  const pass = await passOf(ctx, claimId, userId)
  return pass !== null && pass.expiresAt > Date.now()
}

/**
 * Opens a claim, or keeps it open. A new opening writes its history line in
 * the same transaction as the pass, so nobody can read without a trace.
 */
export async function openFor(
  ctx: MutationCtx,
  member: Doc<'claimMembers'>,
  action: 'created' | 'opened',
) {
  const { claimId, userId, role } = member
  const expiresAt = Math.min(Date.now() + PASS_MS, member.endsAt ?? Infinity)
  const pass = await passOf(ctx, claimId, userId)
  if (pass && pass.expiresAt > Date.now()) {
    await ctx.db.patch('openPasses', pass._id, { expiresAt })
    return
  }
  // It has lapsed, but its scheduled removal has not run yet.
  if (pass) await ctx.db.delete('openPasses', pass._id)
  await ctx.db.insert('viewLog', { claimId, userId, role, action })
  const passId = await ctx.db.insert('openPasses', {
    claimId,
    userId,
    expiresAt,
  })
  await ctx.scheduler.runAt(expiresAt, internal.passes.expire, { passId })
}

/** Reviewers look and comment. Everyone else may add papers. */
export function mustBeAbleToAdd(member: Doc<'claimMembers'>) {
  if (member.role === 'reviewer') throw new ConvexError({ code: 'not_allowed' })
}

/** The patient sees every file. Others see their own and those shown to them. */
export function mayOpen(member: Doc<'claimMembers'>, file: Doc<'files'>) {
  return (
    member.role === 'owner' ||
    file.addedBy === member.userId ||
    member.papers === 'all' ||
    (member.papers?.includes(file.paperId) ?? false)
  )
}
