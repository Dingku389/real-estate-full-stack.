import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { loadBusiness } from './config/business'
import './styles/index.css'
// Pull the admin-managed address/phone/hours first so the footer and Visit section render the saved values immediately.
void loadBusiness().finally(() => ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>))
