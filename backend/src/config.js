import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// The database is Node's built-in SQLite, which needs Node 22.13 or newer.
const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`\nThis project needs Node.js 22.13 or newer (you have ${process.versions.node}).\nInstall the current LTS from https://nodejs.org and run it again.\n`)
  process.exit(1)
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const env = process.env
const list = (v, d) => (v ?? d).split(',').map((s) => s.trim()).filter(Boolean)

export const DEFAULT_JWT_SECRET = 'change-me-in-production'
export const DEFAULT_ADMIN_PASSWORD = 'admin123'

export const config = {
  root,
  env: env.NODE_ENV ?? 'development',
  port: Number(env.PORT ?? 4000),
  dbPath: path.resolve(root, env.DB_PATH ?? 'data/halden-rowe.db'),
  uploadDir: path.resolve(root, env.UPLOAD_DIR ?? 'uploads'),
  // Set when the API is on a different domain than the sites, so upload URLs are absolute.
  publicApiOrigin: (env.PUBLIC_API_ORIGIN ?? '').replace(/\/$/, ''),
  jwtSecret: env.JWT_SECRET ?? DEFAULT_JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN ?? '8h',
  adminEmail: (env.ADMIN_EMAIL ?? 'admin@example.com').toLowerCase(),
  adminPassword: env.ADMIN_PASSWORD ?? DEFAULT_ADMIN_PASSWORD,
  corsOrigins: list(env.CORS_ORIGINS, 'http://localhost:5173,http://localhost:5174'),
  trustProxy: env.TRUST_PROXY ?? '',
  rateLimitDisabled: env.RATE_LIMIT_DISABLED === 'true',
}

/** Refuse to run in production with the placeholder secrets. */
export function assertSafeForProduction() {
  if (config.env !== 'production') return
  const problems = []
  if (config.jwtSecret === DEFAULT_JWT_SECRET || config.jwtSecret.length < 32) problems.push('JWT_SECRET must be a random string of at least 32 characters')
  if (config.adminPassword === DEFAULT_ADMIN_PASSWORD) problems.push('ADMIN_PASSWORD must be changed from the demo value')
  if (problems.length) {
    console.error('Refusing to start in production:\n - ' + problems.join('\n - '))
    process.exit(1)
  }
}
