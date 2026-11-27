// Central API config. In local dev the Vite server proxies /api to the backend (see vite.config.ts).
// For a hosted build, set VITE_API_BASE_URL (e.g. https://api.yourdomain.com/api) at build time.
export const API_BASE_URL: string = ((import.meta as any).env?.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '')
export const wait = (ms = 600) => new Promise((r) => setTimeout(r, ms)) // kept for compatibility; no longer used now that real calls are made

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

/** Small fetch wrapper: JSON in, JSON out, throws ApiError on non-2xx. */
export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
  })
  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try { msg = (await res.json()).error ?? msg } catch { /* non-JSON error body */ }
    throw new ApiError(res.status, msg)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}
