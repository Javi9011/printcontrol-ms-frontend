import axios from 'axios'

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

const addAuthInterceptor = (instance: ReturnType<typeof axios.create>) => {
  instance.interceptors.request.use((config) => {
    const token = localStorage.getItem('access')

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  })
}

const addErrorInterceptor = (instance: ReturnType<typeof axios.create>) => {
  instance.interceptors.response.use(
    (res) => res,
    (err) => {
      console.error('API Error:', err.response?.data || err.message)
      return Promise.reject(err)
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
