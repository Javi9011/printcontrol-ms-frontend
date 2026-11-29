
import { Routes, Route, Outlet } from 'react-router-dom'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'
import Equipos from './pages/Equipos'
import Clientes from './pages/Clientes'
import Contratos from './pages/Contratos'
import Alertas from './pages/Alertas'
import Mantenimiento from './pages/Mantenimiento'
import Login from './pages/Login'
import ProtectedRoute from './components/ProtectedRoute'
import { NotificationProvider } from './context/NotificationContext'
import { AuthProvider } from './context/AuthContext'

function PrivateLayout() {
  return (
    <div className="flex min-h-screen w-full bg-gray-50">
      <Navbar />
      <main className="min-w-0 flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<PrivateLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/equipos" element={<Equipos />} />
              <Route path="/clientes" element={<Clientes />} />
              <Route path="/contratos" element={<Contratos />} />
              <Route path="/alertas" element={<Alertas />} />
              <Route path="/mantenimiento" element={<Mantenimiento />} />
            </Route>
          </Route>
        </Routes>
      </NotificationProvider>
    </AuthProvider>
  )
}
