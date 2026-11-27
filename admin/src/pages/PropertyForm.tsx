import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { propertyStore } from '../services/adminService'
import ImageUploader from '../components/common/ImageUploader'
import type { Property } from '../types'
const blank: Omit<Property, 'id'> = { title: '', slug: '', description: '', price: 0, location: '', propertyType: 'Villa', listingType: 'buy', bedrooms: 0, bathrooms: 0, area: 0, images: [], features: [], status: 'Available' }
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
/** Create/edit form. Images are uploaded through ImageUploader (POST /uploads) and stored as returned URLs. */
export default function PropertyForm() {
  const { id } = useParams(); const nav = useNavigate(); const isNew = id === 'new'
  const [v, setV] = useState<Omit<Property, 'id'>>(blank); const [errs, setErrs] = useState<string[]>([]); const [busy, setBusy] = useState(false)
  useEffect(() => { if (!isNew && id) void propertyStore.get(id).then((p) => p && setV(p)) }, [id, isNew])
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((o) => ({ ...o, [k]: val }))
  async function submit(e: FormEvent) {
    e.preventDefault(); const er: string[] = []
    if (v.title.trim().length < 3) er.push('Title is required.'); if (!v.location.trim()) er.push('Area is required.'); if (v.price <= 0) er.push('Price must be greater than zero.'); if (v.images.length === 0) er.push('Upload at least one image.')
    setErrs(er); if (er.length) return
    setBusy(true); const data = { ...v, slug: v.slug || slugify(v.title) }
    try { if (isNew) await propertyStore.create(data); else await propertyStore.update(id!, data) } catch (x) { setErrs([x instanceof Error ? x.message : 'Could not save the property.']); setBusy(false); return }
    nav('/properties')
  }
  const T = ({ k, label, type = 'text' }: { k: 'title' | 'slug' | 'location'; label: string; type?: string }) => <div><label className="lbl" htmlFor={k}>{label}</label><input id={k} type={type} className="inp" value={v[k]} onChange={(e) => set(k, e.target.value)} /></div>
  const N = ({ k, label }: { k: 'price' | 'bedrooms' | 'bathrooms' | 'area'; label: string }) => <div><label className="lbl" htmlFor={k}>{label}</label><input id={k} type="number" min={0} className="inp" value={v[k]} onChange={(e) => set(k, Number(e.target.value))} /></div>
  return (<form onSubmit={submit} noValidate className="max-w-3xl"><h1 className="font-serif text-4xl">{isNew ? 'Add property' : 'Edit property'}</h1>
    {errs.length > 0 && <ul role="alert" className="mt-4 border border-red-300 bg-red-50 p-3 text-sm text-red-800">{errs.map((x) => <li key={x}>{x}</li>)}</ul>}
    <div className="mt-6 grid gap-5 sm:grid-cols-2"><T k="title" label="Title" /><T k="slug" label="URL slug (auto if blank)" /><T k="location" label="Area" /><N k="price" label="Price (rent = per month)" />
      <div><label className="lbl" htmlFor="pt">Type</label><select id="pt" className="inp" value={v.propertyType} onChange={(e) => set('propertyType', e.target.value as Property['propertyType'])}>{['Villa', 'Apartment', 'Penthouse', 'Townhouse', 'Commercial'].map((x) => <option key={x}>{x}</option>)}</select></div>
      <div><label className="lbl" htmlFor="lt">Listing</label><select id="lt" className="inp" value={v.listingType} onChange={(e) => set('listingType', e.target.value as Property['listingType'])}><option value="buy">Buy</option><option value="rent">Rent</option></select></div>
      <N k="bedrooms" label="Bedrooms" /><N k="bathrooms" label="Bathrooms" /><N k="area" label="Area (sq ft)" />
      <div><label className="lbl" htmlFor="st">Status</label><select id="st" className="inp" value={v.status} onChange={(e) => set('status', e.target.value as Property['status'])}>{['Available', 'Under offer', 'Sold'].map((x) => <option key={x}>{x}</option>)}</select></div></div>
    <label className="lbl mt-5" htmlFor="d">Description</label><textarea id="d" rows={4} className="inp" value={v.description} onChange={(e) => set('description', e.target.value)} />
    <div className="mt-5"><ImageUploader label="Images (first is the cover)" value={v.images} onChange={(urls) => set('images', urls)} /></div>
    <label className="lbl mt-5" htmlFor="f">Features (comma separated)</label><input id="f" className="inp" value={v.features.join(', ')} onChange={(e) => set('features', e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} />
    <div className="mt-8 flex gap-3"><button className="btn btn-solid" disabled={busy}>{busy ? 'Saving…' : 'Save property'}</button><button type="button" className="btn btn-line" onClick={() => nav('/properties')}>Cancel</button></div></form>)
}
