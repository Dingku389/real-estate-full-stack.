import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { HttpError } from '../utils/http.js'

export const signToken = (user) =>
  jwt.sign({ sub: user.id, email: user.email, role: 'admin' }, config.jwtSecret, { algorithm: 'HS256', expiresIn: config.jwtExpiresIn })

/** Require `Authorization: Bearer <token>` from POST /auth/login. */
export function requireAdmin(req, _res, next) {
  const h = req.headers.authorization ?? ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  if (!token) return next(new HttpError(401, 'Authentication required'))
  try {
    const p = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] })
    if (p.role !== 'admin') throw new Error('bad role')
    req.user = { id: p.sub, email: p.email }
    next()
  } catch {
    next(new HttpError(401, 'Session expired or invalid. Please sign in again.'))
  }
}
