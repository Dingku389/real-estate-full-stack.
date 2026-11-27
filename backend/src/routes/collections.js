import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { db } from '../db.js'
import { requireAdmin } from '../middleware/auth.js'
import { areaSchema, serviceSchema, testimonialSchema } from '../schemas.js'
import { notFound, parse, parsePatch, wrap } from '../utils/http.js'

/**
 * Builds list/get/create/update/delete routes for a simple content table.
 * Reads are public (the customer site renders them); writes need an admin token.
 * Items keep insertion order, so new items appear at the end of the list.
 */
function collection(table, schema, columns) {
  const router = Router()
  const cols = Object.keys(columns) // API field -> db column
  const toApi = (r) => ({ id: r.id, ...Object.fromEntries(cols.map((k) => [k, r[columns[k]]])) })
  const get = (id) => db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id)

  router.get('/', wrap((_req, res) => res.json(db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all().map(toApi))))
  router.get('/:id', wrap((req, res) => { const r = get(req.params.id); if (!r) throw notFound(); res.json(toApi(r)) }))

  router.post('/', requireAdmin, wrap((req, res) => {
    const d = parse(schema, req.body); const id = randomUUID()
    db.prepare(`INSERT INTO ${table} (id, ${cols.map((k) => columns[k]).join(', ')}) VALUES (?, ${cols.map(() => '?').join(', ')})`).run(id, ...cols.map((k) => d[k]))
    res.status(201).json(toApi(get(id)))
  }))

  router.put('/:id', requireAdmin, wrap((req, res) => {
    const cur = get(req.params.id); if (!cur) throw notFound()
    const patch = parsePatch(schema, req.body)
    const merged = parse(schema, { ...toApi(cur), ...patch })
    db.prepare(`UPDATE ${table} SET ${cols.map((k) => `${columns[k]} = ?`).join(', ')} WHERE id = ?`).run(...cols.map((k) => merged[k]), cur.id)
    res.json(toApi(get(cur.id)))
  }))

  router.delete('/:id', requireAdmin, wrap((req, res) => {
    if (!db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id).changes) throw notFound()
    res.status(204).end()
  }))
  return router
}

const same = (...keys) => Object.fromEntries(keys.map((k) => [k, k]))
export const testimonials = collection('testimonials', testimonialSchema, same('quote', 'name', 'context'))
export const services = collection('services', serviceSchema, same('title', 'description'))
export const areas = collection('areas', areaSchema, same('name', 'blurb', 'listings', 'image'))
