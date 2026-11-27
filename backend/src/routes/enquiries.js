import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { db } from '../db.js'
import { requireAdmin } from '../middleware/auth.js'
import { publicFormLimiter } from '../middleware/limits.js'
import { contactSchema, enquiryPatchSchema, listingSubmissionSchema } from '../schemas.js'
import { notFound, parse, wrap } from '../utils/http.js'

const toEnquiry = (r) => ({
  id: r.id, name: r.name, email: r.email, ...(r.phone ? { phone: r.phone } : {}), message: r.message,
  ...(r.property_id ? { propertyId: r.property_id } : {}), createdAt: r.created_at, status: r.status,
})

/** Public form endpoints, mounted at the API root: POST /contact and POST /listings. */
export const publicForms = Router()

// POST /contact  { name, email, phone?, message, propertyId? }  -> 201 { ok: true }
publicForms.post('/contact', publicFormLimiter, wrap((req, res) => {
  const d = parse(contactSchema, req.body)
  db.prepare('INSERT INTO enquiries (id, name, email, phone, message, property_id) VALUES (?, ?, ?, ?, ?, ?)')
    .run(randomUUID(), d.name, d.email, d.phone, d.message, d.propertyId)
  res.status(201).json({ ok: true })
}))

// POST /listings  { ownerName, email, address, propertyType, notes? }  -> 201 { ok: true }
publicForms.post('/listings', publicFormLimiter, wrap((req, res) => {
  const d = parse(listingSubmissionSchema, req.body)
  db.prepare('INSERT INTO listing_submissions (id, owner_name, email, address, property_type, notes) VALUES (?, ?, ?, ?, ?, ?)')
    .run(randomUUID(), d.ownerName, d.email, d.address, d.propertyType, d.notes)
  res.status(201).json({ ok: true })
}))

/** Admin inbox: /enquiries */
export const enquiries = Router()
enquiries.use(requireAdmin) // contains personal data, so nothing here is public

enquiries.get('/', wrap((_req, res) => {
  res.json(db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC, rowid DESC').all().map(toEnquiry))
}))
enquiries.get('/:id', wrap((req, res) => {
  const r = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id); if (!r) throw notFound('Enquiry'); res.json(toEnquiry(r))
}))
enquiries.put('/:id', wrap((req, res) => {
  const { status } = parse(enquiryPatchSchema, req.body) // only the status can be changed
  if (!db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(status, req.params.id).changes) throw notFound('Enquiry')
  res.json(toEnquiry(db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id)))
}))
enquiries.delete('/:id', wrap((req, res) => {
  if (!db.prepare('DELETE FROM enquiries WHERE id = ?').run(req.params.id).changes) throw notFound('Enquiry')
  res.status(204).end()
}))

/** Admin only: seller submissions from POST /listings. */
export const listingSubmissions = Router()
// requireAdmin is per-route (not router.use) so it cannot swallow the public POST /listings that shares this path
listingSubmissions.get('/', requireAdmin, wrap((_req, res) => {
  res.json(db.prepare('SELECT * FROM listing_submissions ORDER BY created_at DESC, rowid DESC').all()
    .map((r) => ({ id: r.id, ownerName: r.owner_name, email: r.email, address: r.address, propertyType: r.property_type, notes: r.notes ?? undefined, createdAt: r.created_at })))
}))
