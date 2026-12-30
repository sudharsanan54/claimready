import { defineSchema, defineTable } from 'convex/server'

export default defineSchema({
  // App settings only. Google details stay inside Convex Auth.
  users: defineTable({}),
})
