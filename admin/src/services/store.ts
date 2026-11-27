// Generic REST store. One instance per resource, e.g. createStore<Property>('properties') talks to
//   GET /properties  GET /properties/:id  POST /properties  PUT /properties/:id  DELETE /properties/:id
// The customer site reads the same database through the same API, which is how admin edits appear publicly.
import { ApiError, request } from '../config/api'
export interface Store<T extends { id: string }> { list(): Promise<T[]>; get(id: string): Promise<T | undefined>; create(item: Omit<T, 'id'>): Promise<T>; update(id: string, patch: Partial<T>): Promise<T>; remove(id: string): Promise<void> }
export function createStore<T extends { id: string }>(resource: string): Store<T> {
  const base = `/${resource}`
  return {
    list: () => request<T[]>(base),
    async get(id) { try { return await request<T>(`${base}/${encodeURIComponent(id)}`) } catch (e) { if (e instanceof ApiError && e.status === 404) return undefined; throw e } },
    create: (item) => request<T>(base, { method: 'POST', body: JSON.stringify(item) }),
    update: (id, patch) => request<T>(`${base}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(patch) }),
    async remove(id) { await request<void>(`${base}/${encodeURIComponent(id)}`, { method: 'DELETE' }) },
  }
}
