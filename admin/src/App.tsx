import { Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from './components/layout/AdminLayout'
import { auth } from './services/authService'
import Login from './pages/Login'; import Dashboard from './pages/Dashboard'; import Properties from './pages/Properties'; import PropertyForm from './pages/PropertyForm'
import Enquiries from './pages/Enquiries'; import Content from './pages/Content'; import Settings from './pages/Settings'
/** All routes except /login require a session. INTEGRATION POINT: replace auth.isLoggedIn with a token check. */
const Guard = () => (auth.isLoggedIn() ? <AdminLayout /> : <Navigate to="/login" replace />)
export default function App() {
  return <Routes><Route path="/login" element={<Login />} /><Route element={<Guard />}><Route path="/" element={<Dashboard />} /><Route path="/properties" element={<Properties />} /><Route path="/properties/:id" element={<PropertyForm />} /><Route path="/enquiries" element={<Enquiries />} /><Route path="/content" element={<Content />} /><Route path="/settings" element={<Settings />} /></Route><Route path="*" element={<Navigate to="/" replace />} /></Routes>
}
