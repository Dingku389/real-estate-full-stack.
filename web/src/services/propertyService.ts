// Customer-site data access. Every function calls the backend API (backend/src/routes).
// Read failures are logged and degrade to an empty result so a backend hiccup never white-screens the page.
import { ApiError, request } from '../config/api'
import type { Area, ListingPayload, Property, PropertyFilters, Service, Testimonial } from '../types'

const safe = async <T,>(label: string, fallback: T, fn: () => Promise<T>): Promise<T> => {
  try { return await fn() } catch (e) { console.error(`[api] ${label} failed`, e); return fallback }
}

/** GET /properties?location=&propertyType=&listingType=&maxPrice= */
export function searchProperties(filters: PropertyFilters = {}): Promise<Property[]> {
  const q = new URLSearchParams()
  if (filters.location) q.set('location', filters.location)
  if (filters.propertyType) q.set('propertyType', filters.propertyType)
  if (filters.listingType) q.set('listingType', filters.listingType)
  if (filters.maxPrice) q.set('maxPrice', String(filters.maxPrice))
  const qs = q.toString()
  return safe('searchProperties', [], () => request<Property[]>(`/properties${qs ? `?${qs}` : ''}`))
}
/** GET /properties */
export const getProperties = () => searchProperties()
/** GET /properties/featured */
export const getFeaturedProperties = (): Promise<Property[]> => safe('getFeaturedProperties', [], () => request<Property[]>('/properties/featured'))
/** GET /properties/:slug  (404 -> null) */
export async function getPropertyBySlug(slug: string): Promise<Property | null> {
  try { return await request<Property>(`/properties/${encodeURIComponent(slug)}`) }
  catch (e) { if (!(e instanceof ApiError && e.status === 404)) console.error('[api] getPropertyBySlug failed', e); return null }
}
/** GET /properties/locations: area names for the search filter */
export const getLocations = (fallback: string[]): Promise<string[]> => safe('getLocations', fallback, () => request<string[]>('/properties/locations'))
/** POST /listings */
export const submitListing = (payload: ListingPayload): Promise<{ ok: true }> => request('/listings', { method: 'POST', body: JSON.stringify(payload) })
/** GET /areas, /services, /testimonials */
export const getAreas = (): Promise<Area[]> => safe('getAreas', [], () => request<Area[]>('/areas'))
export const getServices = (): Promise<Service[]> => safe('getServices', [], () => request<Service[]>('/services'))
export const getTestimonials = (): Promise<Testimonial[]> => safe('getTestimonials', [], () => request<Testimonial[]>('/testimonials'))
