import { enquiryStore } from '../services/adminService'
import { useList } from '../hooks'
/** Inbox for POST /contact submissions coming from the customer site. */
export default function Enquiries() {
  const { items, reload } = useList(enquiryStore)
  return (<><h1 className="font-serif text-4xl">Enquiries</h1><ul className="mt-8 space-y-4">{!items ? <li>Loading…</li> : items.length === 0 ? <li className="text-stone">No enquiries yet.</li> : items.map((e) => <li key={e.id} className="border border-stone/30 bg-white p-5">
    <div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{e.name} <span className={`ml-2 px-2 py-0.5 text-xs ${e.status === 'new' ? 'bg-brass text-ink' : 'bg-bone text-stone'}`}>{e.status}</span></p><time className="text-sm text-stone" dateTime={e.createdAt}>{new Date(e.createdAt).toLocaleString('en-IN')}</time></div>
    <p className="mt-2">{e.message}</p><p className="mt-2 text-sm text-stone"><a href={`mailto:${e.email}`} className="hover:text-brass">{e.email}</a>{e.phone && ` · ${e.phone}`}{e.propertyId && ` · about property ${e.propertyId}`}</p>
    <div className="mt-4 flex gap-4 text-sm"><button className="hover:text-brass" onClick={async () => { await enquiryStore.update(e.id, { status: e.status === 'new' ? 'handled' : 'new' }); reload() }}>Mark as {e.status === 'new' ? 'handled' : 'new'}</button><button className="text-red-700" onClick={async () => { if (confirm('Delete this enquiry?')) { await enquiryStore.remove(e.id); reload() } }}>Delete</button></div></li>)}</ul></>)
}
