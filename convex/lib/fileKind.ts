export const MOST_BYTES = 5 * 1024 * 1024
export const MOST_FILES = 25
// Per person, so one account can't use up the free plan's 1 GB.
export const MOST_STORED = 50 * 1024 * 1024
export const MOST_A_DAY = 60

const kinds = [
  { type: 'application/pdf', starts: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { type: 'image/jpeg', starts: [0xff, 0xd8, 0xff] },
  {
    type: 'image/png',
    starts: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  },
] as const

/** What a file really is, from its first bytes. Its name proves nothing. */
export function kindOf(bytes: ArrayBuffer) {
  const first = new Uint8Array(bytes, 0, Math.min(8, bytes.byteLength))
  return (
    kinds.find(({ starts }) => starts.every((byte, i) => first[i] === byte))
      ?.type ?? null
  )
}

/** A name that is safe to show and to save as. */
export function safeName(name: string) {
  const safe = name
    .replace(
      /[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,
      '',
    )
    .replace(/[/\\:*?"<>|]/g, '-')
    .trim()
    .slice(0, 100)
  return safe || 'Paper'
}
