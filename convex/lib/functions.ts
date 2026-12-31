// Every public function goes through a wrapper in this file, so nobody can
// forget the sign-in check. tests/wrappers.test.ts fails if one does not.
import { getAuthUserId } from '@convex-dev/auth/server'
import {
  customAction,
  customCtx,
  customMutation,
  customQuery,
} from 'convex-helpers/server/customFunctions'
import { ConvexError, v } from 'convex/values'
import { internal } from '../_generated/api'
import {
  action,
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from '../_generated/server'
import { hasPass, memberOf, notFound } from './access'

// The user comes from the session, never from a value the browser sends.
async function signedInUser(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx)
  if (userId === null) throw new ConvexError({ code: 'signed_out' })
  return { userId }
}

export const userQuery = customQuery(query, customCtx(signedInUser))
export const userMutation = customMutation(mutation, customCtx(signedInUser))

// For anything that reads or changes one claim. It needs a signed-in person,
// current membership and a live pass, and answers "not found" without them.
const openClaim = {
  args: { claimId: v.string() },
  input: async (ctx: QueryCtx | MutationCtx, args: { claimId: string }) => {
    const { userId } = await signedInUser(ctx)
    const { claim, member } = await memberOf(ctx, userId, args.claimId)
    if (!(await hasPass(ctx, claim._id, userId))) throw notFound()
    return { ctx: { userId, claim, member }, args: {} }
  },
}

export const claimQuery = customQuery(query, openClaim)
export const claimMutation = customMutation(mutation, openClaim)

// The same checks for functions that only our own actions call.
export const internalClaimQuery = customQuery(internalQuery, openClaim)
export const internalClaimMutation = customMutation(internalMutation, openClaim)

// Actions can't read the database, so they ask a query to do the checks first.
export const claimAction = customAction(action, {
  args: { claimId: v.string() },
  input: async (ctx, { claimId }) => {
    await ctx.runQuery(internal.files.check, { claimId })
    return { ctx: { claimId }, args: {} }
  },
})
