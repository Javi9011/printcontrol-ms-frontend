import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { authApi } from '../api/client'

interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  rol: 'ADMINISTRADOR' | 'OPERADOR'
  is_active: boolean
}

interface LoginResponse {
  access: string
  refresh: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // Cerrar sesión y limpiar los tokens almacenados.
  const logout = () => {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')
    setUser(null)
  }

  // Obtener los datos del usuario autenticado.
  const loadUser = async (token: string) => {
    const response = await authApi.get<User>('/auth/me/', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (!response.data.is_active) {
      throw new Error('La cuenta está desactivada.')
    }

    setUser(response.data)
  }

  // Iniciar sesión.
  const login = async (email: string, password: string) => {
    const response = await authApi.post<LoginResponse>(
      '/auth/login/',
      { email, password }
    )

    localStorage.setItem('access', response.data.access)
    localStorage.setItem('refresh', response.data.refresh)

    try {
      await loadUser(response.data.access)
    } catch (error) {
      logout()
      throw error
    }
  }

  // Escuchar cuando el sistema de renovación JWT
  // detecta que la sesión ya no puede renovarse.
  useEffect(() => {
    const handleSessionExpired = () => {
      logout()
    }

    window.addEventListener(
      'auth:session-expired',
      handleSessionExpired
    )

    return () => {
      window.removeEventListener(
        'auth:session-expired',
        handleSessionExpired
      )
    }
  }, [])

  // Restaurar la sesión cuando el usuario recarga la aplicación.
  useEffect(() => {
    const token = localStorage.getItem('access')

    if (!token) {
      setLoading(false)
      return
    }

    loadUser(token)
      .catch(() => {
        logout()
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider')
  }

  return context
}
