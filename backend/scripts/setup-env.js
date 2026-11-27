// Creates backend/.env from .env.example with a freshly generated JWT_SECRET (only if .env does not exist yet).
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const target = path.join(root, '.env')
if (fs.existsSync(target)) { console.log('backend/.env already exists, leaving it as is.') }
else {
  const text = fs.readFileSync(path.join(root, '.env.example'), 'utf8').replace('JWT_SECRET=change-me-in-production', `JWT_SECRET=${randomBytes(48).toString('hex')}`)
  fs.writeFileSync(target, text)
  console.log('Created backend/.env with a new random JWT_SECRET.')
}
