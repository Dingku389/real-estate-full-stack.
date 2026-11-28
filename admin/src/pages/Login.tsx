import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { auth } from '../services/authService'
export default function Login() {
  const nav = useNavigate(); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const d = new FormData(e.currentTarget); setBusy(true); let ok = false; try { ok = await auth.login(String(d.get('email')), String(d.get('password'))) } catch { setBusy(false); setErr('Cannot reach the server. Is the backend running?'); return } setBusy(false); ok ? nav('/') : setErr('Email or password is incorrect.') }
  return (
    <div className="grid min-h-screen place-items-center bg-ink p-5"><form onSubmit={submit} className="w-full max-w-sm bg-paper p-8"><h1 className="font-serif text-3xl">Admin sign in</h1><p className="mt-1 text-sm text-stone">Demo login: Realadmin@example.com / Realadmin123</p>
      <label htmlFor="email" className="lbl mt-6">Email</label><input id="email" name="email" type="email" required className="inp" autoComplete="username" />
      <label htmlFor="password" className="lbl mt-4">Password</label><input id="password" name="password" type="password" required className="inp" autoComplete="current-password" />
      {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}<button disabled={busy} className="btn btn-solid mt-6 w-full">{busy ? 'Signing in…' : 'Sign in'}</button></form></div>)
}
