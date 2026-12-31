import { v } from 'convex/values'
import { internal } from './_generated/api'
import { internalMutation } from './_generated/server'

/** Closes a claim for everyone, at once. */
export const closeAll = internalMutation({
  args: { claimId: v.id('claims') },
  returns: v.null(),
  handler: async (ctx, { claimId }) => {
    for await (const pass of ctx.db
      .query('openPasses')
      .withIndex('by_claimId_and_userId', (q) => q.eq('claimId', claimId)))
      await ctx.db.delete('openPasses', pass._id)
    return null
  },
})

// Removing the pass makes every open screen of that claim empty at once.
export const expire = internalMutation({
  args: { passId: v.id('openPasses') },
  returns: v.null(),
  handler: async (ctx, { passId }) => {
    const pass = await ctx.db.get('openPasses', passId)
    if (!pass) return null
    if (pass.expiresAt > Date.now())
      await ctx.scheduler.runAt(pass.expiresAt, internal.passes.expire, {
        passId,
      })
    else await ctx.db.delete('openPasses', passId)
    return null
  },
})
