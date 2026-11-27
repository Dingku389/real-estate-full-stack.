import { Link } from 'react-router-dom'
import { enquiryStore, propertyStore } from '../services/adminService'
import { useList } from '../hooks'
export default function Dashboard() {
  const { items: props } = useList(propertyStore); const { items: enq } = useList(enquiryStore)
  const count = (s: string) => props?.filter((p) => p.status === s).length ?? '…'
  const stats: [string, string | number][] = [['Total listings', props?.length ?? '…'], ['Available', count('Available')], ['Under offer', count('Under offer')], ['New enquiries', enq?.filter((e) => e.status === 'new').length ?? '…']]
  return (<><h1 className="font-serif text-4xl">Dashboard</h1>
    <dl className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([k, v]) => <div key={k} className="border border-stone/30 bg-white p-5"><dt className="text-sm text-stone">{k}</dt><dd className="font-serif text-4xl text-brass">{v}</dd></div>)}</dl>
    <h2 className="mt-12 font-serif text-2xl">Latest enquiries</h2>
    <ul className="mt-4 divide-y divide-stone/20 border-y border-stone/20">{enq?.slice(0, 5).map((e) => <li key={e.id} className="py-3"><span className="font-medium">{e.name}</span> <span className="text-sm text-stone">{e.status === 'new' ? '· new' : ''}</span><p className="text-sm text-stone">{e.message}</p></li>)}</ul>
    <Link to="/properties/new" className="btn btn-solid mt-8">Add a property</Link></>)
}
