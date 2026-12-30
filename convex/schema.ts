import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export const role = v.union(
  v.literal('owner'),
  v.literal('helper'),
  v.literal('desk'),
  v.literal('reviewer'),
)
export const claimType = v.union(
  v.literal('cashless'),
  v.literal('paid'),
  v.literal('accident'),
)

export default defineSchema({
  // App settings only. Google details stay inside Convex Auth.
  users: defineTable({}),

  claims: defineTable({
    // A name the family will recognise. Never an illness.
    nickname: v.string(),
    type: claimType,
    hospital: v.string(),
    insurer: v.string(),
    // Calendar days in India, as YYYY-MM-DD.
    admittedOn: v.string(),
    dischargedOn: v.union(v.string(), v.null()),
    // From the person's own policy. Null means they have not found it yet.
    daysToSend: v.union(v.number(), v.null()),
    state: v.union(v.literal('collecting')),
  }),

  claimMembers: defineTable({
    claimId: v.id('claims'),
    userId: v.id('users'),
    role,
    endsAt: v.union(v.number(), v.null()),
  })
    .index('by_claimId_and_userId', ['claimId', 'userId'])
    .index('by_userId', ['userId']),

  // Short permission to read one claim. Made only after a line in viewLog.
  openPasses: defineTable({
    claimId: v.id('claims'),
    userId: v.id('users'),
    expiresAt: v.number(),
  }).index('by_claimId_and_userId', ['claimId', 'userId']),

  // Add-only. Nothing may change or remove a line, except deleting the claim.
  viewLog: defineTable({
    claimId: v.id('claims'),
    userId: v.id('users'),
    role,
    action: v.union(v.literal('created'), v.literal('opened')),
  })
    .index('by_claimId', ['claimId'])
    .index('by_claimId_and_userId', ['claimId', 'userId']),
})
