import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details }
}
export const notFound = (what = 'Resource') => new HttpError(404, `${what} not found`)

/** Wrap async route handlers so rejections reach the error middleware (Express 4 does not do this itself). */
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

/** Parse with a zod schema; throws a 400 HttpError listing every problem. */
export function parse(schema, data) {
  const r = schema.safeParse(data)
  if (r.success) return r.data
  throw zodToHttp(r.error)
}
/**
 * Partial update: validate only the fields that were actually sent.
 * (schema.partial() alone is not enough: fields with .default() would be filled in and silently overwrite stored values.)
 */
export function parsePatch(schema, data) {
  const parsed = parse(schema.partial(), data)
  const sent = new Set(Object.keys(data ?? {}))
  return Object.fromEntries(Object.entries(parsed).filter(([k]) => sent.has(k)))
}
export function zodToHttp(err) {
  const details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
  const first = details[0]
  return new HttpError(400, first ? `${first.field ? first.field + ': ' : ''}${first.message}` : 'Invalid request', details)
}

export const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) err = zodToHttp(err)
  if (err?.type === 'entity.parse.failed') err = new HttpError(400, 'Request body is not valid JSON')
  if (err?.type === 'entity.too.large') err = new HttpError(413, 'Request body too large')
  if (err?.name === 'MulterError') err = new HttpError(400, err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 8 MB)' : err.message)
  const status = err.status && err.status < 600 ? err.status : 500
  if (status >= 500) console.error(err)
  res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message, ...(err.details ? { details: err.details } : {}) })
}
