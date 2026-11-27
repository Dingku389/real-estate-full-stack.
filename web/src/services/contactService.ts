// POST /contact { name, email, phone?, message, propertyId? } -> 201 { ok: true }. Throws on failure (the form shows its error state).
import { request } from '../config/api'
import type { ContactPayload } from '../types'
export const submitContact = (payload: ContactPayload): Promise<{ ok: true }> =>
  request('/contact', { method: 'POST', body: JSON.stringify(payload) })
