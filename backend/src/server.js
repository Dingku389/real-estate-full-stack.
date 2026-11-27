import { createApp } from './app.js'
import { assertSafeForProduction, config } from './config.js'
import { ensureAdmin, seedBusinessDefaults, seedDemoContent } from './seed.js'

assertSafeForProduction()
ensureAdmin()
seedBusinessDefaults()
if (process.env.SEED_DEMO !== 'false') seedDemoContent() // fills only EMPTY tables, so real data is never overwritten

const server = createApp().listen(config.port, () => {
  console.log(`\nHalden & Rowe API running on http://localhost:${config.port}/api  (${config.env})`)
  console.log(`Database: ${config.dbPath}`)
})
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => process.exit(0)))
