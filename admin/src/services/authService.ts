// Real auth: POST /auth/login -> { token }. The token lives in sessionStorage and is sent as a Bearer header on every request (config/api.ts).
import { ApiError, request, tokenStore } from '../config/api'

/** Reads the token's expiry so an expired session sends the user to /login instead of showing a broken page. */
function valid(token: string | null): boolean {
  if (!token) return false
  try { const { exp } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return typeof exp !== 'number' || exp * 1000 > Date.now() } catch { return false }
}

export const auth = {
  isLoggedIn: () => valid(tokenStore.get()),
  /** Resolves true on success, false for wrong credentials; other failures (network, server) throw. */
  async login(email: string, password: string) {
    try {
      const { token } = await request<{ token: string }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }, { auth: false })
      tokenStore.set(token); return true
    } catch (e) { if (e instanceof ApiError && (e.status === 401 || e.status === 400)) return false; throw e }
  },
  logout() { void request('/auth/logout', { method: 'POST' }).catch(() => undefined); tokenStore.clear() },
}
