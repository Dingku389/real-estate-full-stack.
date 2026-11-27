import { Building2, Inbox, LayoutDashboard, LogOut, Newspaper, Settings } from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { auth } from '../../services/authService'
/** Sidebar shell for every authenticated page. */
export default function AdminLayout() {
  const nav = useNavigate()
  const items = [['/', 'Dashboard', LayoutDashboard], ['/properties', 'Properties', Building2], ['/enquiries', 'Enquiries', Inbox], ['/content', 'Contents', Newspaper], ['/settings', 'Business details', Settings]] as const
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="bg-ink p-5 text-paper lg:sticky lg:top-0 lg:h-screen">
        <p className="font-serif text-2xl">Halden<span className="text-brass"> &amp; </span>Rowe</p><p className="text-xs text-paper/60">Admin console</p>
        <nav aria-label="Admin" className="mt-6 flex gap-1 overflow-x-auto lg:flex-col">{items.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex items-center gap-3 whitespace-nowrap px-3 py-2.5 text-sm ${isActive ? 'bg-paper/10 text-brass' : 'text-paper/80 hover:text-paper'}`}><Icon size={16} aria-hidden />{label}</NavLink>)}</nav>
        <button onClick={() => { auth.logout(); nav('/login') }} className="mt-4 flex items-center gap-3 px-3 py-2.5 text-sm text-paper/70 hover:text-paper lg:absolute lg:bottom-5"><LogOut size={16} aria-hidden />Sign out</button>
      </aside>
      <main className="p-5 md:p-10"><Outlet /></main>
    </div>
  )
}
