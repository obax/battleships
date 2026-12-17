import { existsSync } from 'node:fs'
import path from 'node:path'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { createApp } from './app'
import { openStore } from './store'

const PORT = Number(process.env.PORT ?? 8787)
const dbPath =
  process.env.DATABASE_PATH ??
  path.resolve(import.meta.dirname, '../data/battleships.db')
const clientDist = path.resolve(import.meta.dirname, '../../client/dist')

const app = createApp({ store: openStore(dbPath) })

// In development Vite serves the client and proxies /api here. After
// `npm run build` this one process can serve the whole thing.
if (existsSync(clientDist)) {
  const root = path.relative(process.cwd(), clientDist)
  app.use('/*', serveStatic({ root }))
  app.get('/*', serveStatic({ root, path: 'index.html' }))
}

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`)
  console.log(`Database: ${dbPath}`)
})
