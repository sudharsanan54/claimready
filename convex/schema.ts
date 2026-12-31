import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'
import { places } from './lib/checklist'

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

export const place = v.union(...places.map((name) => v.literal(name)))
export const paperStatus = v.union(
  v.literal('needed'),
  // The paper is there. It never means the insurer will accept it.
  v.literal('ready'),
  v.literal('notNeeded'),
  v.literal('rejected'),
)
export const fileType = v.union(
  v.literal('application/pdf'),
  v.literal('image/jpeg'),
  v.literal('image/png'),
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
    // Version of the checklist it started with. Missing on the first claims,
    // which get their papers the next time they are opened.
    checklist: v.optional(v.string()),
  }),

  claimMembers: defineTable({
    claimId: v.id('claims'),
    userId: v.id('users'),
    role,
    endsAt: v.union(v.number(), v.null()),
    // Whose files they may open besides their own. The patient sees all.
    papers: v.optional(v.union(v.literal('all'), v.array(v.id('papers')))),
  })
    .index('by_claimId_and_userId', ['claimId', 'userId'])
    .index('by_userId', ['userId']),

  papers: defineTable({
    claimId: v.id('claims'),
    // Key in lib/checklist.ts, or null for one the family added.
    item: v.union(v.string(), v.null()),
    title: v.string(),
    place,
    status: paperStatus,
    // Why it is not needed, or what the insurer said was wrong with it.
    reason: v.union(v.string(), v.null()),
  }).index('by_claimId', ['claimId']),

  // Never give out a link to storageId. Convex links are open to anyone.
  files: defineTable({
    claimId: v.id('claims'),
    paperId: v.id('papers'),
    storageId: v.id('_storage'),
    name: v.string(),
    type: fileType,
    size: v.number(),
    addedBy: v.id('users'),
  })
    .index('by_claimId', ['claimId'])
    .index('by_storageId', ['storageId'])
    .index('by_addedBy', ['addedBy']),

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
    action: v.union(
      v.literal('created'),
      v.literal('opened'),
      v.literal('addedFile'),
      v.literal('openedFile'),
      v.literal('removedFile'),
    ),
    // The paper's title, for lines about a file.
    paper: v.optional(v.string()),
  })
    .index('by_claimId', ['claimId'])
    .index('by_claimId_and_userId', ['claimId', 'userId'])
    .index('by_userId_and_action', ['userId', 'action']),
})
