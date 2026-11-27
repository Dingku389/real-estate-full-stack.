// Business contact details. The values below are only fallbacks; main.tsx calls loadBusiness() before the first render
// and overwrites them with whatever the admin saved under "Business details" (GET /api/settings/business).
// Footer and Visit read this object, so they need no changes.
import { request } from './api'

export const business = {
  addressLines: ['12 Sample Street', 'Vijay Nagar, Indore', 'Madhya Pradesh 452010'],
  phone: '+91 00000 00000',
  email: 'hello@example.com',
  hours: [['Monday to Friday', '10:00 to 19:00'], ['Saturday', '10:00 to 16:00'], ['Sunday', 'By appointment']] as [string, string][],
  // Fallback map URL from .env (VITE_GOOGLE_MAPS_EMBED_URL); the admin's saved value wins when set.
  mapEmbedUrl: ((import.meta as any).env?.VITE_GOOGLE_MAPS_EMBED_URL ?? '') as string,
  mapLat: 22.7533,
  mapLng: 75.8937,
}

/** Loads the admin-managed details into `business` (waits at most 2.5 s so a slow API never blocks the page). */
export async function loadBusiness(): Promise<void> {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500)
    const b = await request<typeof business>('/settings/business', { signal: ctl.signal }).finally(() => clearTimeout(t))
    if (b.addressLines?.length) business.addressLines = b.addressLines
    if (b.phone) business.phone = b.phone
    if (b.email) business.email = b.email
    if (b.hours?.length) business.hours = b.hours
    if (b.mapEmbedUrl) business.mapEmbedUrl = b.mapEmbedUrl
    if (typeof b.mapLat === 'number' && Number.isFinite(b.mapLat)) business.mapLat = b.mapLat
    if (typeof b.mapLng === 'number' && Number.isFinite(b.mapLng)) business.mapLng = b.mapLng
  } catch (e) { console.warn('[api] using default business details', e) }
}
