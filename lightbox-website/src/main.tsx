import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import Store from './Store.tsx'
import ProductDetail from './ProductDetail.tsx'
import CustomOrder from './CustomOrder.tsx'
import AdminLogin from './admin/Login.tsx'
import AdminDashboard from './admin/Dashboard.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/store" element={<Store />} />
        <Route path="/store/product/:id" element={<ProductDetail />} />
        <Route path="/custom" element={<CustomOrder />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
