import { useState } from 'react'
import CollectionEditor from '../components/common/CollectionEditor'
import { areaStore, serviceStore } from '../services/adminService'
/** Editable marketing content shown on the customer site. */
export default function Content() {
  const [tab, setTab] = useState<'s' | 'a'>('s')
  const tabs = [['s', 'Services'], ['a', 'Areas']] as const
  return (<><h1 className="font-serif text-4xl">Contents</h1>
    <div role="tablist" className="mt-6 flex gap-6 border-b border-stone/30">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`pb-2 ${tab === k ? 'border-b-2 border-brass text-brass' : 'text-stone'}`}>{l}</button>)}</div>
    <div className="mt-6 max-w-3xl" role="tabpanel">
      {tab === 's' && <CollectionEditor store={serviceStore} titleKey="title" fields={[{ key: 'title', label: 'Title' }, { key: 'description', label: 'Description', type: 'textarea' }]} />}
      {tab === 'a' && <CollectionEditor store={areaStore} titleKey="name" fields={[{ key: 'name', label: 'Area name' }, { key: 'blurb', label: 'Short description', type: 'textarea' }, { key: 'listings', label: 'Listings count', type: 'number' }, { key: 'image', label: 'Area image', type: 'image' }]} />}</div></>)
}
