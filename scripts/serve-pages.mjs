import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', txt: 'text/plain', json: 'application/json' }
const output = /^(index\.html|r\/index\.html|(?:FONT-LICENSES|LICENSE)\.txt|assets\/index-[\w-]+\.(css|js)|r\/v\d+\.\d+\.\d+\/[a-z0-9]+(?:-[a-z0-9]+)*\.json)$/

export async function servePages(port = 0, directory = 'dist') {
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1')
    const path = url.pathname === '/' ? 'index.html' : url.pathname === '/r/' ? 'r/index.html' : url.pathname.slice(1)
    if (request.method !== 'GET' || !output.test(path)) {
      response.writeHead(404).end()
      return
    }
    try {
      const content = await readFile(`${directory}/${path}`)
      response.writeHead(200, { 'content-type': mime[path.split('.').at(-1)], 'x-content-type-options': 'nosniff' }).end(content)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise((accept, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', accept)
  })
  return { server, url: `http://127.0.0.1:${server.address().port}/` }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const { url } = await servePages(Number(process.argv[2] ?? 4173))
  console.log(url)
}
