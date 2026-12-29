import { describe, expect, test } from 'vitest'

const files = import.meta.glob<string>('../convex/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const builders = /\b(query|mutation|action|httpAction)\b/

/** Files that build a public function without a wrapper. */
export function unwrapped(sources: Record<string, string>) {
  return Object.entries(sources)
    .filter(([path]) => !path.includes('/_generated/'))
    .filter(([path]) => !path.endsWith('/lib/functions.ts'))
    .filter(([, code]) =>
      [
        ...code.matchAll(
          /import\s*([^;'"]*?)\s*from\s*['"][^'"]*(?:_generated\/server|convex\/server)['"]/g,
        ),
      ].some(([, names]) => builders.test(names) || names.includes('*')),
    )
    .map(([path]) => path)
}

describe('public functions', () => {
  test('all go through a wrapper in convex/lib/functions.ts', () => {
    expect(Object.keys(files).length).toBeGreaterThan(5)
    expect(unwrapped(files)).toEqual([])
  })

  test('this check notices one that does not', () => {
    const bad =
      "import {\n  internalQuery,\n  query,\n} from './_generated/server'"
    const good = "import { internalQuery } from './_generated/server'"
    expect(
      unwrapped({ '../convex/a.ts': bad, '../convex/b.ts': good }),
    ).toEqual(['../convex/a.ts'])
  })
})
