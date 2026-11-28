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
  mapLat: 22.7533,
  mapLng: 75.8937,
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

const isValidCoord = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
const roundCoord = (n) => Math.round(n * 1e6) / 1e6

export function extractCoordsFromText(raw) {
  let s = String(raw ?? '').trim()
  const iframeSrc = s.match(/<iframe[^>]+src=["']([^"']+)["']/i)
  if (iframeSrc) s = iframeSrc[1].trim()
  const direct = s.match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/)
  if (direct) {
    const lat = Number(direct[1]); const lng = Number(direct[2])
    if (isValidCoord(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  const pin3d4d = s.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/i)
  if (pin3d4d) {
    const lat = Number(pin3d4d[1]); const lng = Number(pin3d4d[2])
    if (isValidCoord(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  const embed2d3d = s.match(/!2d(-?\d+(?:\.\d+)?)!3d(-?\d+(?:\.\d+)?)/i)
  if (embed2d3d) {
    const lng = Number(embed2d3d[1]); const lat = Number(embed2d3d[2])
    if (isValidCoord(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  const osmParams = s.match(/mlat=(-?\d+(?:\.\d+)?).*?mlon=(-?\d+(?:\.\d+)?)/i)
  if (osmParams) {
    const lat = Number(osmParams[1]); const lng = Number(osmParams[2])
    if (isValidCoord(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  const osmHash = s.match(/#map=\d+\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/i)
  if (osmHash) {
    const lat = Number(osmHash[1]); const lng = Number(osmHash[2])
    if (isValidCoord(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  const gmaps = s.match(/(?:@|[?&](?:q|query|ll)=)(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i)
  if (gmaps) {
    const lat = Number(gmaps[1]); const lng = Number(gmaps[2])
    if (isValidCoord(lat, lng)) return [roundCoord(lat), roundCoord(lng)]
  }
  return null
}

function extractPlaceFromMapUrl(raw) {
  try {
    const u = new URL(raw)
    const q = u.searchParams.get('q') || u.searchParams.get('query')
    if (q && !/^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(q.trim())) return q.trim()
    const placeMatch = u.pathname.match(/\/maps\/place\/([^/]+)/i)
    if (placeMatch) return decodeURIComponent(placeMatch[1].replace(/\+/g, ' '))
  } catch { /* not a URL */ }
  return null
}

const SHORT_MAP_HOSTS = new Set(['maps.app.goo.gl', 'goo.gl', 'g.co'])

// GET /settings/geocode?q=...  (admin: resolves place names, coordinates, and Google/OSM map URLs)
settings.get('/geocode', requireAdmin, wrap(async (req, res) => {
  let q = String(req.query.q ?? '').trim()
  if (!q) throw new HttpError(400, 'Search query is required.')

  const directCoords = extractCoordsFromText(q)
  if (directCoords) return res.json({ results: [{ label: `${directCoords[0]}, ${directCoords[1]}`, lat: directCoords[0], lng: directCoords[1] }] })

  // Follow redirects for known Google Maps short links (maps.app.goo.gl / goo.gl / g.co)
  try {
    const u = new URL(q)
    if (u.protocol === 'https:' && SHORT_MAP_HOSTS.has(u.hostname.toLowerCase())) {
      const r = await fetch(u.toString(), { method: 'GET', redirect: 'follow', headers: { 'User-Agent': 'HaldenRoweRealEstate/1.0' } })
      const finalUrl = r.url || q
      const coords = extractCoordsFromText(finalUrl)
      if (coords) return res.json({ results: [{ label: `${coords[0]}, ${coords[1]}`, lat: coords[0], lng: coords[1] }] })
      q = extractPlaceFromMapUrl(finalUrl) ?? q
    } else {
      q = extractPlaceFromMapUrl(q) ?? q
    }
  } catch { /* plain text query */ }

  // 1) Try Nominatim from backend with proper User-Agent (avoids browser CORS/403)
  try {
    const nom = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`, {
      headers: { 'User-Agent': 'HaldenRoweRealEstate/1.0 (admin-location-picker)', Accept: 'application/json' },
    })
    if (nom.ok) {
      const items = await nom.json()
      if (Array.isArray(items) && items.length) {
        return res.json({
          results: items.map((i) => ({ label: i.display_name, lat: roundCoord(Number(i.lat)), lng: roundCoord(Number(i.lon)) }))
            .filter((i) => isValidCoord(i.lat, i.lng)),
        })
      }
    }
  } catch { /* fall through to Photon */ }

  // 2) Fallback: Photon (Komoot) geocoder
  try {
    const ph = await fetch(`https://photon.komoot.io/api/?limit=5&q=${encodeURIComponent(q)}`, { headers: { Accept: 'application/json' } })
    if (ph.ok) {
      const data = await ph.json()
      const features = Array.isArray(data?.features) ? data.features : []
      const results = features.map((f) => {
        const [lng, lat] = f.geometry?.coordinates ?? []
        const p = f.properties ?? {}
        const label = [p.name, p.street, p.city || p.town || p.village, p.state, p.country].filter(Boolean).join(', ')
        return { label: label || `${lat}, ${lng}`, lat: roundCoord(Number(lat)), lng: roundCoord(Number(lng)) }
      }).filter((i) => isValidCoord(i.lat, i.lng))
      return res.json({ results })
    }
  } catch { /* fall through */ }

  res.json({ results: [] })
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
