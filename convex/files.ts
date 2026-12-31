import { ConvexError, v } from 'convex/values'
import { internal } from './_generated/api'
import type { Id } from './_generated/dataModel'
import { internalMutation, type MutationCtx } from './_generated/server'
import { mayOpen, mustBeAbleToAdd, notFound } from './lib/access'
import {
  kindOf,
  MOST_A_DAY,
  MOST_BYTES,
  MOST_FILES,
  MOST_STORED,
  safeName,
} from './lib/fileKind'
import {
  claimAction,
  claimMutation,
  internalClaimMutation,
  internalClaimQuery,
} from './lib/functions'
import { paperOf } from './papers'
import { fileType } from './schema'

const fileOut = v.object({ name: v.string(), type: fileType, bytes: v.bytes() })

const DAY = 24 * 60 * 60 * 1000

async function withinToday(
  ctx: MutationCtx,
  userId: Id<'users'>,
  action: 'addedFile' | 'openedFile',
) {
  const lines = await ctx.db
    .query('viewLog')
    .withIndex('by_userId_and_action', (q) =>
      q
        .eq('userId', userId)
        .eq('action', action)
        .gt('_creationTime', Date.now() - DAY),
    )
    .take(MOST_A_DAY)
  if (lines.length === MOST_A_DAY)
    throw new ConvexError({ code: 'enough_today' })
}

/** Lets an action check access before it does any work. */
export const check = internalClaimQuery({
  args: {},
  returns: v.null(),
  handler: async () => null,
})

export const add = claimAction({
  args: { paperId: v.id('papers'), name: v.string(), bytes: v.bytes() },
  returns: v.null(),
  handler: async (ctx, { paperId, name, bytes }): Promise<null> => {
    const type = kindOf(bytes)
    if (type === null) throw new ConvexError({ code: 'wrong_kind' })
    if (bytes.byteLength > MOST_BYTES)
      throw new ConvexError({ code: 'too_big' })
    const storageId = await ctx.storage.store(new Blob([bytes], { type }))
    try {
      await ctx.runMutation(internal.files.save, {
        claimId: ctx.claimId,
        paperId,
        storageId,
        name: safeName(name),
        type,
        size: bytes.byteLength,
      })
    } catch (error) {
      await ctx.storage.delete(storageId)
      throw error
    }
    return null
  },
})

export const save = internalClaimMutation({
  args: {
    paperId: v.id('papers'),
    storageId: v.id('_storage'),
    name: v.string(),
    type: fileType,
    size: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    mustBeAbleToAdd(ctx.member)
    const claimId = ctx.claim._id
    const paper = await paperOf(ctx, claimId, args.paperId)
    const files = await ctx.db
      .query('files')
      .withIndex('by_claimId', (q) => q.eq('claimId', claimId))
      .take(MOST_FILES)
    if (files.length === MOST_FILES)
      throw new ConvexError({ code: 'too_many_files' })
    await withinToday(ctx, ctx.userId, 'addedFile')
    let stored = args.size
    for await (const file of ctx.db
      .query('files')
      .withIndex('by_addedBy', (q) => q.eq('addedBy', ctx.userId))) {
      stored += file.size
      if (stored > MOST_STORED) throw new ConvexError({ code: 'too_much' })
    }
    await ctx.db.insert('files', { ...args, claimId, addedBy: ctx.userId })
    await ctx.db.patch('papers', paper._id, { status: 'ready', reason: null })
    await ctx.db.insert('viewLog', {
      claimId,
      userId: ctx.userId,
      role: ctx.member.role,
      action: 'addedFile',
      paper: paper.title,
    })
    return null
  },
})

/** Writes the history line, then hands over the file itself. Never a link. */
export const view = claimAction({
  args: { fileId: v.id('files') },
  returns: fileOut,
  handler: async (ctx, { fileId }): Promise<typeof fileOut.type> => {
    const file = await ctx.runMutation(internal.files.recordView, {
      claimId: ctx.claimId,
      fileId,
    })
    const blob = await ctx.storage.get(file.storageId)
    if (!blob) throw notFound()
    return { name: file.name, type: file.type, bytes: await blob.arrayBuffer() }
  },
})

export const recordView = internalClaimMutation({
  args: { fileId: v.id('files') },
  returns: v.object({
    storageId: v.id('_storage'),
    name: v.string(),
    type: fileType,
  }),
  handler: async (ctx, { fileId }) => {
    const file = await ctx.db.get('files', fileId)
    if (!file || file.claimId !== ctx.claim._id || !mayOpen(ctx.member, file))
      throw notFound()
    await withinToday(ctx, ctx.userId, 'openedFile')
    const paper = await paperOf(ctx, ctx.claim._id, file.paperId)
    await ctx.db.insert('viewLog', {
      claimId: ctx.claim._id,
      userId: ctx.userId,
      role: ctx.member.role,
      action: 'openedFile',
      paper: paper.title,
    })
    return { storageId: file.storageId, name: file.name, type: file.type }
  },
})

/** The patient can remove any file. Others can remove only their own. */
export const remove = claimMutation({
  args: { fileId: v.id('files') },
  returns: v.null(),
  handler: async (ctx, { fileId }) => {
    const file = await ctx.db.get('files', fileId)
    if (!file || file.claimId !== ctx.claim._id || !mayOpen(ctx.member, file))
      throw notFound()
    if (ctx.member.role !== 'owner' && file.addedBy !== ctx.userId)
      throw new ConvexError({ code: 'not_allowed' })
    const paper = await paperOf(ctx, ctx.claim._id, file.paperId)
    await ctx.storage.delete(file.storageId)
    await ctx.db.delete('files', fileId)
    const left = await ctx.db
      .query('files')
      .withIndex('by_claimId', (q) => q.eq('claimId', ctx.claim._id))
      .take(MOST_FILES)
    // Safer to ask again than to say "ready" with nothing there.
    if (
      paper.status === 'ready' &&
      !left.some((other) => other.paperId === paper._id)
    )
      await ctx.db.patch('papers', paper._id, { status: 'needed' })
    await ctx.db.insert('viewLog', {
      claimId: ctx.claim._id,
      userId: ctx.userId,
      role: ctx.member.role,
      action: 'removedFile',
      paper: paper.title,
    })
    return null
  },
})

/** Daily. Removes stored files that never reached a claim, after a day. */
export const sweep = internalMutation({
  args: { cursor: v.union(v.string(), v.null()) },
  returns: v.null(),
  handler: async (ctx, { cursor }) => {
    const { page, isDone, continueCursor } = await ctx.db.system
      .query('_storage')
      .paginate({ numItems: 100, cursor })
    const dayAgo = Date.now() - DAY
    for (const stored of page) {
      if (stored._creationTime > dayAgo) continue
      const file = await ctx.db
        .query('files')
        .withIndex('by_storageId', (q) => q.eq('storageId', stored._id))
        .first()
      if (!file) await ctx.storage.delete(stored._id)
    }
    if (!isDone)
      await ctx.scheduler.runAfter(0, internal.files.sweep, {
        cursor: continueCursor,
      })
    return null
  },
})
