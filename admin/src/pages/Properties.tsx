import { useState } from 'react'
import { Link } from 'react-router-dom'
import { propertyStore } from '../services/adminService'
import { useList } from '../hooks'
import { formatPrice } from '../utils/format'
import type { PropertyStatus } from '../types'
/** Listing table. Status changes and deletes call the store immediately (optimistic reload). */
export default function Properties() {
  const { items, reload } = useList(propertyStore); const [q, setQ] = useState('')
  const rows = items?.filter((p) => (p.title + p.location).toLowerCase().includes(q.toLowerCase()))
  return (<><div className="flex flex-wrap items-center justify-between gap-4"><h1 className="font-serif text-4xl">Properties</h1><Link to="/properties/new" className="btn btn-solid">Add property</Link></div>
    <label htmlFor="q" className="sr-only">Search listings</label><input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title or area" className="inp mt-6 max-w-sm" />
    <div className="mt-6 overflow-x-auto bg-white"><table className="tbl w-full min-w-[40rem]"><thead><tr><th>Title</th><th>Area</th><th>Price</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
      {!rows ? <tr><td colSpan={5}>Loading…</td></tr> : rows.length === 0 ? <tr><td colSpan={5}>No listings found.</td></tr> : rows.map((p) => <tr key={p.id}><td className="font-medium">{p.title}<br /><span className="text-xs text-stone">{p.propertyType} · {p.listingType}</span></td><td>{p.location}</td><td>{formatPrice(p.price, p.listingType === 'rent')}</td>
        <td><label className="sr-only" htmlFor={`s-${p.id}`}>Status of {p.title}</label><select id={`s-${p.id}`} value={p.status} onChange={async (e) => { await propertyStore.update(p.id, { status: e.target.value as PropertyStatus }); reload() }} className="inp w-auto py-1">{['Available', 'Under offer', 'Sold'].map((s) => <option key={s}>{s}</option>)}</select></td>
        <td className="whitespace-nowrap text-right"><Link className="mr-4 hover:text-brass" to={`/properties/${p.id}`}>Edit</Link><button className="text-red-700" onClick={async () => { if (confirm(`Delete "${p.title}"? This removes it from the customer site.`)) { await propertyStore.remove(p.id); reload() } }}>Delete</button></td></tr>)}</tbody></table></div></>)
}
