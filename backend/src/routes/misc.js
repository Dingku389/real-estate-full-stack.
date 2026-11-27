import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import { Router } from 'express'
import multer from 'multer'
import { config } from '../config.js'
import { db, parseJson } from '../db.js'
import { requireAdmin, signToken } from '../middleware/auth.js'
import { loginLimiter } from '../middleware/limits.js'
import { businessSchema, loginSchema } from '../schemas.js'
import { HttpError, parse, wrap } from '../utils/http.js'

export const DEFAULT_BUSINESS = {
  addressLines: ['12 Sample Street', 'Vijay Nagar, Indore', 'Madhya Pradesh 452010'],
  phone: '+91 00000 00000',
  email: 'hello@example.com',
  hours: [['Monday to Friday', '10:00 to 19:00'], ['Saturday', '10:00 to 16:00'], ['Sunday', 'By appointment']],
  mapEmbedUrl: '',
}

// ---------- auth ----------
export const auth = Router()
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10) // keeps timing similar when the email is unknown

// POST /auth/login { email, password } -> { token, user }
auth.post('/login', loginLimiter, wrap(async (req, res) => {
  const { email, password } = parse(loginSchema, req.body)
  const user = db.prepare('SELECT * FROM admin_users WHERE email = ?').get(email.toLowerCase())
  const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH)
  if (!user || !ok) throw new HttpError(401, 'Email or password is incorrect.')
  res.json({ token: signToken(user), user: { id: user.id, email: user.email } })
}))
auth.get('/me', requireAdmin, (req, res) => res.json({ user: req.user }))
// Tokens are stateless; the admin app discards its token. Endpoint exists so the client has a logout call.
auth.post('/logout', (_req, res) => res.status(204).end())

// ---------- settings ----------
export const settings = Router()
const readBusiness = () => {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'business'").get()
  return row ? { ...DEFAULT_BUSINESS, ...parseJson(row.value, {}) } : DEFAULT_BUSINESS
}
// GET /settings/business  (public: feeds the customer site's Visit section and footer)
settings.get('/business', (_req, res) => res.json(readBusiness()))
// PUT /settings/business  (admin)
settings.put('/business', requireAdmin, wrap((req, res) => {
  const d = parse(businessSchema, req.body)
  db.prepare("INSERT INTO settings (key, value) VALUES ('business', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(JSON.stringify(d))
  res.json(readBusiness())
}))

// ---------- uploads ----------
export const uploads = Router()
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif' }
const upload = multer({
  storage: multer.diskStorage({
    destination: (_r, _f, cb) => cb(null, config.uploadDir),
    filename: (_r, file, cb) => cb(null, randomUUID() + EXT[file.mimetype]), // extension from the checked mime type, never from the user's filename
  }),
  limits: { fileSize: 8 * 1024 * 1024, files: 20 },
  fileFilter: (_r, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new HttpError(400, 'Only JPEG, PNG, WebP, GIF or AVIF images are allowed'))),
})

// Magic-byte check so a renamed non-image cannot slip through on the mime header alone.
const SIGNATURES = { 'image/jpeg': [[0xff, 0xd8, 0xff]], 'image/png': [[0x89, 0x50, 0x4e, 0x47]], 'image/gif': [[0x47, 0x49, 0x46, 0x38]], 'image/webp': [[0x52, 0x49, 0x46, 0x46]], 'image/avif': [] }
const looksLikeImage = (file) => {
  const sigs = SIGNATURES[file.mimetype]
  if (!sigs.length) return true // AVIF/HEIF boxes vary; rely on mime + extension
  const head = Buffer.alloc(4); const fd = fs.openSync(file.path, 'r'); fs.readSync(fd, head, 0, 4, 0); fs.closeSync(fd)
  return sigs.some((s) => s.every((b, i) => head[i] === b))
}

// POST /uploads  multipart, field "files" (or "file")  -> { urls: ["/uploads/<id>.jpg", …] }
uploads.post('/', requireAdmin, upload.any(), wrap((req, res) => {
  const files = req.files ?? []
  if (!files.length) throw new HttpError(400, 'No image received')
  const bad = files.filter((f) => !looksLikeImage(f))
  if (bad.length) { files.forEach((f) => fs.rmSync(f.path, { force: true })); throw new HttpError(400, 'One of the files is not a valid image') }
  res.status(201).json({ urls: files.map((f) => `${config.publicApiOrigin}/uploads/${path.basename(f.path)}`) })
}))
