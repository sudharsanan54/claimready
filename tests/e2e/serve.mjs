// Serves the built files the way Netlify does: same headers, clean addresses,
// 404 page and the rule in public/_redirects. Only for tests.
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'

const dir = 'dist/client'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const rules = []
for (const line of readFileSync(`${dir}/_headers`, 'utf8').split('\n')) {
  if (line.startsWith('/')) rules.push([line.replace('*', ''), []])
  else if (line.trim()) {
    const at = line.indexOf(':')
    rules.at(-1)[1].push([line.slice(0, at).trim(), line.slice(at + 1).trim()])
  }
}

createServer((request, response) => {
  const path = normalize(new URL(request.url, 'http://x').pathname)
  for (const [prefix, headers] of rules)
    if (path.startsWith(prefix))
      for (const [name, value] of headers) response.setHeader(name, value)
  const wanted = path === '/' ? '/index' : path
  const signedIn = path.startsWith('/claims/') ? ['/claims.html'] : []
  const file = [wanted, `${wanted}.html`, ...signedIn]
    .map((name) => join(dir, name))
    .find((name) => existsSync(name) && statSync(name).isFile())
  response.statusCode = file ? 200 : 404
  const sent = file ?? `${dir}/404.html`
  response.setHeader('Content-Type', types[extname(sent)] ?? 'text/plain')
  response.end(readFileSync(sent))
}).listen(4173, 'localhost')
