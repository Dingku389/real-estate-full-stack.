import { useState, type FormEvent } from 'react'
import type { Store } from '../../services/store'
import { useList } from '../../hooks'
import ImageUploader from './ImageUploader'
export interface FieldDef<T> { key: keyof T & string; label: string; type?: 'text' | 'number' | 'textarea' | 'image' }
/** Generic list editor driven by a field config, so services and areas share one component. */
export default function CollectionEditor<T extends { id: string }>({ store, fields, titleKey }: { store: Store<T>; fields: FieldDef<T>[]; titleKey: keyof T & string }) {
  const { items, reload } = useList(store); const [editing, setEditing] = useState<Partial<T> | null>(null)
  async function save(e: FormEvent) { e.preventDefault(); if (!editing) return; if (editing.id) await store.update(editing.id, editing); else await store.create(editing as Omit<T, 'id'>); setEditing(null); reload() }
  return (<div>
    <button className="btn btn-solid" onClick={() => setEditing({} as Partial<T>)}>Add new</button>
    {editing && <form onSubmit={save} className="mt-6 grid gap-4 border border-stone/30 bg-white p-5">{fields.map((f) => f.type === 'image' ? <ImageUploader key={f.key} label={f.label} multiple={false} value={editing[f.key] ? [String(editing[f.key])] : []} onChange={(u) => setEditing({ ...editing, [f.key]: u[0] ?? '' })} /> : <div key={f.key}><label className="lbl" htmlFor={`f-${f.key}`}>{f.label}</label>{f.type === 'textarea' ? <textarea id={`f-${f.key}`} required rows={3} className="inp" value={String(editing[f.key] ?? '')} onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} /> : <input id={`f-${f.key}`} required type={f.type ?? 'text'} className="inp" value={String(editing[f.key] ?? '')} onChange={(e) => setEditing({ ...editing, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value })} />}</div>)}
      <div className="flex gap-3"><button className="btn btn-solid">Save</button><button type="button" className="btn btn-line" onClick={() => setEditing(null)}>Cancel</button></div></form>}
    <ul className="mt-6 divide-y divide-stone/20 border-y border-stone/20">{items?.map((it) => <li key={it.id} className="flex items-center justify-between gap-4 py-3"><span>{String(it[titleKey])}</span><span className="whitespace-nowrap text-sm"><button className="mr-4 hover:text-brass" onClick={() => setEditing(it)}>Edit</button><button className="text-red-700" onClick={async () => { if (confirm('Delete this item? It will disappear from the customer site.')) { await store.remove(it.id); reload() } }}>Delete</button></span></li>)}</ul></div>)
}
