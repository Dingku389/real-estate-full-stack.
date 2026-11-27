import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { config } from './config.js'
import { db } from './db.js'
import { areas, services, testimonials } from './routes/collections.js'
import { enquiries, listingSubmissions, publicForms } from './routes/enquiries.js'
import { auth, settings, uploads } from './routes/misc.js'
import properties from './routes/properties.js'
import { errorHandler, HttpError } from './utils/http.js'

export function createApp() {
  const app = express()
  if (config.trustProxy) app.set('trust proxy', /^\d+$/.test(config.trustProxy) ? Number(config.trustProxy) : config.trustProxy)
  app.disable('x-powered-by')
  // Uploaded images are shown by sites on other origins (ports/domains), so allow cross-origin embedding.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(cors({ origin: config.corsOrigins, methods: ['GET', 'POST', 'PUT', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }))
  app.use(express.json({ limit: '100kb' }))

  app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d', index: false, dotfiles: 'deny' }))

  const api = express.Router()
  api.get('/health', (_req, res) => { db.prepare('SELECT 1').get(); res.json({ ok: true }) })
  api.use('/auth', auth)
  api.use('/properties', properties)
  api.use('/testimonials', testimonials)
  api.use('/services', services)
  api.use('/areas', areas)
  api.use('/enquiries', enquiries)
  api.use('/listings', listingSubmissions) // GET (admin). POST /listings is in publicForms below
  api.use('/settings', settings)
  api.use('/uploads', uploads)
  api.use('/', publicForms) // POST /contact, POST /listings
  api.use((_req, _res, next) => next(new HttpError(404, 'Endpoint not found')))
  app.use('/api', api)

  app.use(errorHandler)
  return app
}
