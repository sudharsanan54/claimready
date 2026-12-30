// Every public function goes through a wrapper in this file, so nobody can
// forget the sign-in check. tests/wrappers.test.ts fails if one does not.
import { getAuthUserId } from '@convex-dev/auth/server'
import {
  customCtx,
  customMutation,
  customQuery,
} from 'convex-helpers/server/customFunctions'
import { ConvexError } from 'convex/values'
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from '../_generated/server'

// The user comes from the session, never from a value the browser sends.
async function signedInUser(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx)
  if (userId === null) throw new ConvexError({ code: 'signed_out' })
  return { userId }
}

export const userQuery = customQuery(query, customCtx(signedInUser))
export const userMutation = customMutation(mutation, customCtx(signedInUser))
