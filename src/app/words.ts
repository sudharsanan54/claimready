import { ConvexError } from 'convex/values'
import type { FunctionReturnType } from 'convex/server'
import type { api } from '../../convex/_generated/api'
import type { Doc } from '../../convex/_generated/dataModel'

/** The reason our backend gave, or null for anything unexpected. */
export function codeOf(error: unknown): string | null {
  return error instanceof ConvexError &&
    typeof error.data === 'object' &&
    error.data !== null &&
    'code' in error.data
    ? String(error.data.code)
    : null
}

export const stateWords: Record<Doc<'claims'>['state'], string> = {
  collecting: 'Collecting papers',
}

export const roleWords: Record<Doc<'viewLog'>['role'], string> = {
  owner: 'The patient',
  helper: 'A family helper',
  desk: 'The hospital desk',
  reviewer: 'A reviewer',
}

const day = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'long',
  timeZone: 'UTC',
})
/** "2026-12-14" as "14 December 2026". */
export const dayWords = (iso: string) => day.format(new Date(`${iso}T00:00Z`))

const moment = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
})
export const momentWords = (time: number) => moment.format(time)

export type Paper = FunctionReturnType<typeof api.papers.list>[number]

export const placeWords: Record<Paper['place'], string> = {
  home: 'At home',
  insuranceDesk: 'At the insurance desk',
  ward: 'At the ward',
  billing: 'At the billing counter',
  pharmacy: 'At the pharmacy',
  laboratory: 'At the laboratory',
  police: 'At the police station',
  elsewhere: 'Other papers',
}

/** Papers that count, those still to get, and the first of them. */
export function progress(papers: Paper[]) {
  const wanted = papers.filter((paper) => paper.status !== 'notNeeded')
  const missing = wanted.filter((paper) => paper.status !== 'ready')
  return { wanted, missing, next: missing.at(0) }
}

export const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1)
