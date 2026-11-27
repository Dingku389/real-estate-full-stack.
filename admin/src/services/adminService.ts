// One store per resource. All of them hit the backend API (admin-authenticated for writes):
//   /properties  /testimonials  /services  /areas  /enquiries  /settings/business
import { request } from '../config/api'
import type { Area, BusinessInfo, Enquiry, Property, Service, Testimonial } from '../types'
import { createStore } from './store'
export const propertyStore = createStore<Property>('properties')
export const testimonialStore = createStore<Testimonial>('testimonials')
export const serviceStore = createStore<Service>('services')
export const areaStore = createStore<Area>('areas')
export const enquiryStore = createStore<Enquiry>('enquiries')
/** GET/PUT /settings/business: feeds the customer site's Visit section and footer. */
export const businessService = {
  get: () => request<BusinessInfo>('/settings/business'),
  async save(b: BusinessInfo) { await request<BusinessInfo>('/settings/business', { method: 'PUT', body: JSON.stringify(b) }) },
  geocode: (q: string) => request<{ results: Array<{ label: string; lat: number; lng: number }> }>(`/settings/geocode?q=${encodeURIComponent(q)}`),
}
/** POST /uploads (multipart). Returns hosted image URLs. Used by ImageUploader. */
export async function uploadImages(files: File[]): Promise<string[]> {
  const fd = new FormData(); files.forEach((f) => fd.append('files', f))
  const { urls } = await request<{ urls: string[] }>('/uploads', { method: 'POST', body: fd })
  return urls
}
