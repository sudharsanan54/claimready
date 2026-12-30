import { v } from 'convex/values'
import { internal } from './_generated/api'
import { internalMutation } from './_generated/server'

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
