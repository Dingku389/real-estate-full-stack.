// Central API config. In local dev the Vite server proxies /api and /uploads to the backend (see vite.config.ts).
// For a hosted build, set VITE_API_BASE_URL (e.g. https://api.yourdomain.com/api) at build time.
export const API_BASE_URL: string = ((import.meta as any).env?.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '')
export const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms)) // no longer used; kept for compatibility

const TOKEN_KEY = 'admin.token'
export const tokenStore = {
  get: () => { try { return sessionStorage.getItem(TOKEN_KEY) } catch { return null } },
  set: (t: string) => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => { try { sessionStorage.removeItem(TOKEN_KEY) } catch { /* ignore */ } },
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

/** fetch wrapper: adds the Bearer token, parses JSON, throws ApiError, and sends the user to /login when the session has expired. */
export async function request<T>(path: string, init: RequestInit = {}, opts: { auth?: boolean } = {}): Promise<T> {
  const token = tokenStore.get()
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...(token && opts.auth !== false ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
  })
  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try { msg = (await res.json()).error ?? msg } catch { /* non-JSON error body */ }
    if (res.status === 401 && opts.auth !== false) { tokenStore.clear(); if (location.pathname !== '/login') location.assign('/login') }
    throw new ApiError(res.status, msg)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}
