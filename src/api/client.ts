import axios, {
  type InternalAxiosRequestConfig,
} from 'axios'

const BASE_URLS = {
  auth: import.meta.env.VITE_AUTH_URL,
  equipos: import.meta.env.VITE_EQUIPOS_URL,
  clientes: import.meta.env.VITE_CLIENTES_URL,
  alertas: import.meta.env.VITE_ALERTAS_URL,
  mantenimiento: import.meta.env.VITE_MANTENIMIENTO_URL,
}

export const authApi = axios.create({ baseURL: BASE_URLS.auth })
export const equiposApi = axios.create({ baseURL: BASE_URLS.equipos })
export const clientesApi = axios.create({ baseURL: BASE_URLS.clientes })
export const alertasApi = axios.create({ baseURL: BASE_URLS.alertas })
export const mantenimientoApi = axios.create({
  baseURL: BASE_URLS.mantenimiento,
})

// Evita múltiples renovaciones simultáneas.
let refreshPromise: Promise<string> | null = null

interface RefreshResponse {
  access: string
  refresh?: string
}

const refreshAccessToken = async (): Promise<string> => {
  if (refreshPromise) {
    return refreshPromise
  }

  refreshPromise = (async () => {
    const refresh = localStorage.getItem('refresh')

    if (!refresh) {
      throw new Error('No existe un refresh token.')
    }

    const response = await authApi.post<RefreshResponse>(
      '/auth/refresh/',
      { refresh }
    )

    const newAccess = response.data.access

    localStorage.setItem('access', newAccess)

    // SimpleJWT puede entregar un nuevo refresh token.
    if (response.data.refresh) {
      localStorage.setItem('refresh', response.data.refresh)
    }

    return newAccess
  })()

  try {
    return await refreshPromise
  } finally {
    refreshPromise = null
  }
}

const addAuthInterceptor = (
  instance: ReturnType<typeof axios.create>
) => {
  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem('access')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  })
}

const addErrorInterceptor = (
  instance: ReturnType<typeof axios.create>
) => {
  instance.interceptors.response.use(
    (response) => response,

    async (error) => {
      console.error(
        'API Error:',
        error.response?.data || error.message
      )

      const originalRequest = error.config as
        | (InternalAxiosRequestConfig & { _retry?: boolean })
        | undefined

      if (
        error.response?.status !== 401 ||
        !originalRequest ||
        originalRequest._retry ||
        originalRequest.url?.includes('/auth/login/') ||
        originalRequest.url?.includes('/auth/refresh/')
      ) {
        return Promise.reject(error)
      }

      originalRequest._retry = true

      try {
        const newAccess = await refreshAccessToken()

        originalRequest.headers.Authorization = `Bearer ${newAccess}`

        return instance(originalRequest)
      } catch (refreshError) {
        localStorage.removeItem('access')
        localStorage.removeItem('refresh')

        window.dispatchEvent(
          new Event('auth:session-expired')
        )

        return Promise.reject(refreshError)
      }
    }
  )
}

const apiInstances = [
  authApi,
  equiposApi,
  clientesApi,
  alertasApi,
  mantenimientoApi,
]

apiInstances.forEach((instance) => {
  addAuthInterceptor(instance)
  addErrorInterceptor(instance)
})
