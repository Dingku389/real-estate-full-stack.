import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { db, parseJson } from '../db.js'
import { requireAdmin } from '../middleware/auth.js'
import { propertyQuerySchema, propertySchema } from '../schemas.js'
import { notFound, parse, parsePatch, slugify, wrap } from '../utils/http.js'

export const toProperty = (r) => ({
  id: r.id, title: r.title, slug: r.slug, description: r.description, price: r.price, location: r.location,
  propertyType: r.property_type, listingType: r.listing_type, bedrooms: r.bedrooms, bathrooms: r.bathrooms, area: r.area,
  images: parseJson(r.images, []), features: parseJson(r.features, []), status: r.status,
})

const ORDER = 'ORDER BY rowid DESC' // newest first (the admin "Add property" form prepends in the mock too)

/** Returns a slug that is not used by another property (adds -2, -3 … on clash). */
function uniqueSlug(base, ignoreId = null) {
  const root = slugify(base) || 'property'
  let slug = root
  for (let n = 2; db.prepare('SELECT 1 FROM properties WHERE slug = ? AND id IS NOT ?').get(slug, ignoreId); n++) slug = `${root}-${n}`
  return slug
}

const router = Router()

// GET /properties?location=&propertyType=&listingType=&maxPrice=   (public)
router.get('/', wrap((req, res) => {
  const q = parse(propertyQuerySchema, req.query)
  const where = []; const args = []
  if (q.location) { where.push('location = ? COLLATE NOCASE'); args.push(q.location) }
  if (q.propertyType) { where.push('property_type = ?'); args.push(q.propertyType) }
  if (q.listingType) { where.push('listing_type = ?'); args.push(q.listingType) }
  if (q.maxPrice) { where.push('price <= ?'); args.push(q.maxPrice) }
  const sql = `SELECT * FROM properties ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ${ORDER}`
  res.json(db.prepare(sql).all(...args).map(toProperty))
}))

// GET /properties/featured   (public): newest four that are not sold
router.get('/featured', wrap((_req, res) => {
  res.json(db.prepare(`SELECT * FROM properties WHERE status != 'Sold' ${ORDER} LIMIT 4`).all().map(toProperty))
}))

// GET /properties/locations  (public): area names for the search filter (managed areas + any area used by a listing)
router.get('/locations', wrap((_req, res) => {
  const rows = db.prepare(`SELECT name AS n FROM areas UNION SELECT location AS n FROM properties ORDER BY n COLLATE NOCASE`).all()
  res.json(rows.map((r) => r.n))
}))

// GET /properties/:idOrSlug  (public: the customer site uses the slug, the admin uses the id)
router.get('/:key', wrap((req, res) => {
  const row = db.prepare('SELECT * FROM properties WHERE id = ? OR slug = ?').get(req.params.key, req.params.key)
  if (!row) throw notFound('Property')
  res.json(toProperty(row))
}))

// ---- admin only ----
router.post('/', requireAdmin, wrap((req, res) => {
  const d = parse(propertySchema, req.body)
  const id = randomUUID()
  db.prepare(`INSERT INTO properties (id, slug, title, description, price, location, property_type, listing_type, bedrooms, bathrooms, area, images, features, status)
    VALUES (@id, @slug, @title, @description, @price, @location, @propertyType, @listingType, @bedrooms, @bathrooms, @area, @images, @features, @status)`)
    .run({ ...d, id, slug: uniqueSlug(d.slug || d.title), images: JSON.stringify(d.images), features: JSON.stringify(d.features) })
  res.status(201).json(toProperty(db.prepare('SELECT * FROM properties WHERE id = ?').get(id)))
}))

// PUT behaves as a partial update: the admin sends either the whole form or just { status }.
router.put('/:id', requireAdmin, wrap((req, res) => {
  const cur = db.prepare('SELECT * FROM properties WHERE id = ?').get(req.params.id)
  if (!cur) throw notFound('Property')
  const patch = parsePatch(propertySchema, req.body)
  const merged = { ...toProperty(cur), ...patch }
  if (patch.title !== undefined || patch.slug !== undefined) merged.slug = uniqueSlug(patch.slug || (patch.title ?? cur.title), cur.id)
  else merged.slug = cur.slug
  parse(propertySchema, merged) // re-validate the final record
  db.prepare(`UPDATE properties SET slug=@slug, title=@title, description=@description, price=@price, location=@location, property_type=@propertyType,
    listing_type=@listingType, bedrooms=@bedrooms, bathrooms=@bathrooms, area=@area, images=@images, features=@features, status=@status,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=@id`)
    .run({ ...merged, images: JSON.stringify(merged.images), features: JSON.stringify(merged.features) })
  res.json(toProperty(db.prepare('SELECT * FROM properties WHERE id = ?').get(cur.id)))
}))

router.delete('/:id', requireAdmin, wrap((req, res) => {
  if (!db.prepare('DELETE FROM properties WHERE id = ?').run(req.params.id).changes) throw notFound('Property')
  res.status(204).end()
}))

export default router
