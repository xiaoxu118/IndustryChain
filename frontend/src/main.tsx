import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App'
import AdminLayout from './components/admin/AdminLayout'
import IndustryNodesPage from './components/admin/IndustryNodesPage'
import RelationsPage from './components/admin/RelationsPage'
import CompaniesPage from './components/admin/CompaniesPage'
import MappingsPage from './components/admin/MappingsPage'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<IndustryNodesPage />} />
          <Route path="nodes" element={<IndustryNodesPage />} />
          <Route path="relations" element={<RelationsPage />} />
          <Route path="companies" element={<CompaniesPage />} />
          <Route path="mappings" element={<MappingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
)
