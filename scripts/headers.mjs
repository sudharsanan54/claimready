// Runs after the build. Writes the security headers Netlify sends with the
// files. Inline scripts are allowed by their exact hash, never in general.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { loadEnv } from 'vite'

const dir = 'dist/client'
const convex = new URL(loadEnv('production', '.', 'VITE_').VITE_CONVEX_URL)
const socket = convex.origin.replace(/^http/, 'ws')

// Netlify's free plan adds a "Powered by Netlify" badge to every page. This is
// the badge's own script, as read on 30 December 2026. If Netlify changes it,
// the badge stays hidden and the live tests fail: read it before updating this.
const badge = "'sha256-BkKP2XO6WOEc3kXOiLr2ZoY83hamalKjPY9xBcbXVuw='"

const hashes = new Set([badge])
for (const file of readdirSync(dir).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(`${dir}/${file}`, 'utf8')
  if (
    /<style|\sstyle=|\son\w+="/.test(
      html.replace(/<script[\s\S]*?<\/script>/g, ''),
    )
  )
    throw new Error(`${file} has inline styles or handlers, which are blocked`)
  for (const [, attributes, code] of html.matchAll(
    /<script([^>]*)>([\s\S]*?)<\/script>/g,
  ))
    if (!attributes.includes('src='))
      hashes.add(
        `'sha256-${createHash('sha256').update(code).digest('base64')}'`,
      )
}

const policy = [
  "default-src 'none'",
  `script-src 'self' ${[...hashes].sort().join(' ')}`,
  "style-src 'self'",
  // The badge writes the window size into its styles, so a hash can't match.
  // Styles can't run code, and nothing can load from another address.
  "style-src-elem 'self' 'unsafe-inline'",
  "font-src 'self'",
  // blob: is for a photo the page itself has just fetched and checked.
  "img-src 'self' blob:",
  `connect-src 'self' ${convex.origin} ${socket}`,
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ')

writeFileSync(
  `${dir}/_headers`,
  `/*
  Content-Security-Policy: ${policy}
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cross-Origin-Opener-Policy: same-origin
  X-Robots-Tag: noindex
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`,
)
console.log(`_headers written, ${hashes.size} inline scripts allowed by hash`)
