// A tiny local web server. No packages to install. Usage: node tools/serve.mjs [port] [--open]
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const web = path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'web')
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.wasm': 'application/wasm', '.woff2': 'font/woff2' }
let port = Number(process.argv.slice(2).find(a => /^\d+$/.test(a)) ?? 5178)

const server = createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    const file = path.join(web, url.endsWith('/') ? `${url}index.html` : url)
    if (!file.startsWith(web + path.sep)) throw new Error('outside')
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' })
    res.end(body)
  } catch {
    res.writeHead(404).end('Not found')
  }
})
server.on('error', e => {
  if (e.code !== 'EADDRINUSE') throw e
  server.listen(++port, '127.0.0.1')
})
server.on('listening', () => {
  const url = `http://localhost:${port}/`
  console.log(`Medina Survivors: ${url}   (Ctrl+C stops it)`)
  if (process.argv.includes('--open')) {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]]
    spawn(cmd, args, { stdio: 'ignore', detached: true }).unref()
  }
})
server.listen(port, '127.0.0.1')
