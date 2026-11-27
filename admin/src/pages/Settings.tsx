import { useEffect, useState, type FormEvent } from 'react'
import LocationMapPicker from '../components/common/LocationMapPicker'
import { businessService } from '../services/adminService'
import type { BusinessInfo } from '../types'
/** Edits address, contact details, hours and map coordinates shown in the customer site's Visit section and footer. */
export default function Settings() {
  const [b, setB] = useState<BusinessInfo | null>(null); const [saved, setSaved] = useState(false)
  useEffect(() => { void businessService.get().then(setB) }, [])
  if (!b) return <p>Loading…</p>
  const submit = async (e: FormEvent) => { e.preventDefault(); await businessService.save(b); setSaved(true) }
  const up = (p: Partial<BusinessInfo>) => { setSaved(false); setB({ ...b, ...p }) }
  return (<form onSubmit={submit} className="max-w-2xl"><h1 className="font-serif text-4xl">Business details</h1>
    <label className="lbl mt-6" htmlFor="addr">Address (one line per row)</label><textarea id="addr" rows={3} className="inp" value={b.addressLines.join('\n')} onChange={(e) => up({ addressLines: e.target.value.split('\n') })} />
    <div className="mt-5 grid gap-5 sm:grid-cols-2"><div><label className="lbl" htmlFor="ph">Phone</label><input id="ph" className="inp" value={b.phone} onChange={(e) => up({ phone: e.target.value })} /></div><div><label className="lbl" htmlFor="em">Email</label><input id="em" type="email" className="inp" value={b.email} onChange={(e) => up({ email: e.target.value })} /></div></div>
    <label className="lbl mt-5" htmlFor="hrs">Opening hours (format: Day | Hours, one per line)</label><textarea id="hrs" rows={3} className="inp" value={b.hours.map(([d, t]) => `${d} | ${t}`).join('\n')} onChange={(e) => up({ hours: e.target.value.split('\n').map((l) => l.split('|').map((s) => s.trim()) as [string, string]) })} />
    <LocationMapPicker lat={b.mapLat ?? 22.7533} lng={b.mapLng ?? 75.8937} addressLines={b.addressLines} onChange={(mapLat, mapLng) => up({ mapLat, mapLng })} />
    <div className="mt-8 flex items-center gap-4"><button className="btn btn-solid">Save changes</button>{saved && <span role="status" className="text-sm text-moss">Saved.</span>}</div></form>)
}
