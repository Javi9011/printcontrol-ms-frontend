
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Printer,
  LayoutDashboard,
  Users,
  Bell,
  Wrench,
  FileText,
  LogOut,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { alertasService } from '../api'
import { useAuth } from '../context/AuthContext'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/equipos', label: 'Equipos', icon: Printer },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/contratos', label: 'Contratos', icon: FileText },
  { to: '/alertas', label: 'Alertas', icon: Bell },
  { to: '/mantenimiento', label: 'Mantenimiento', icon: Wrench },
]

export default function Navbar() {
  const navigate = useNavigate()
  const { logout } = useAuth()

  const { data: resumen } = useQuery({
    queryKey: ['alertas-resumen'],
    queryFn: alertasService.resumen,
    refetchInterval: 60_000,
  })

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside className="w-56 min-h-screen bg-gray-900 text-white flex flex-col shrink-0">

      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-700">
        <img
          src="/logo-printcontrol.png"
          alt="Logo PrintControl"
          className="w-10 h-10 object-contain rounded-lg"
        />
        <span className="font-semibold text-sm">PrintControl</span>
      </div>

      {/* Nav links */}
      <nav className="flex flex-col gap-1 p-3 flex-1">
        {links.map(({ to, label, icon: Icon, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors relative
              ${isActive
                ? 'bg-blue-600 text-white font-medium'
                : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`
            }
          >
            <Icon size={16} />
            {label}

            {label === 'Alertas' && (resumen?.total_activas ?? 0) > 0 && (
              <span className="ml-auto bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                {resumen!.total_activas}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-gray-700">

        <div className="text-xs text-gray-500 mb-4">
          v1.0.0 — 4 servicios
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-gray-800 hover:text-red-300 transition-colors"
        >
          <LogOut size={16} />
          Cerrar sesión
        </button>

      </div>
    </aside>
  )
}
