import rateLimit from 'express-rate-limit'
import { config } from '../config.js'

const make = (windowMs, limit, message) =>
  config.rateLimitDisabled
    ? (_req, _res, next) => next()
    : rateLimit({ windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: message } })

export const loginLimiter = make(15 * 60_000, 10, 'Too many sign-in attempts. Try again in 15 minutes.')
export const publicFormLimiter = make(15 * 60_000, 20, 'Too many submissions. Please try again later.')
