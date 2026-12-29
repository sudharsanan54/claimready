import { vGoogleProfile } from '@convex-dev/auth/methods/google/server'
import { v } from 'convex/values'
import { internalMutation } from './_generated/server'
import { userQuery } from './lib/functions'

// The name and email from Google are deliberately not copied into our table.
export const createUser = internalMutation({
  args: {
    method: v.object({ name: v.literal('google'), profile: vGoogleProfile }),
  },
  returns: v.id('users'),
  handler: (ctx) => ctx.db.insert('users', {}),
})

export const me = userQuery({
  args: {},
  returns: v.object({ id: v.id('users') }),
  handler: async (ctx) => ({ id: ctx.userId }),
})
