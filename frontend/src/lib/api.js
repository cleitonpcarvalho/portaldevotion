import axios from 'axios'
import { useSessionStore } from '../stores/useSessionStore'

const rawBaseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8002'
const sanitizedBaseURL = rawBaseURL.replace(/\/+$/, '')
const baseURL =
  sanitizedBaseURL.endsWith('/api') || sanitizedBaseURL.includes('/api/')
    ? sanitizedBaseURL
    : `${sanitizedBaseURL}/api`

const refreshClient = axios.create({
  baseURL,
  timeout: 10000,
})

export const apiClient = axios.create({
  baseURL,
  timeout: 10000,
})

apiClient.interceptors.request.use(
  (config) => {
    try {
      const { accessToken } = useSessionStore.getState()
      if (accessToken) {
        config.headers = config.headers || {}
        config.headers.Authorization = `Bearer ${accessToken}`
      }
    } catch {
      // Ignorar falhas da store para não quebrar pedidos públicos.
    }
    return config
  },
  (error) => Promise.reject(error),
)

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    try {
      const originalRequest = error.config
      const status = error.response?.status

      if (!originalRequest || status !== 401 || originalRequest._retry) {
        return Promise.reject(error)
      }

      if (originalRequest.url?.includes('/auth/refresh/')) {
        useSessionStore.getState().clearSession()
        return Promise.reject(error)
      }

      originalRequest._retry = true
      const { refreshToken, clearSession, setAccessToken } = useSessionStore.getState()

      if (!refreshToken) {
        clearSession()
        return Promise.reject(error)
      }

      const { data } = await refreshClient.post('/auth/refresh/', { refresh: refreshToken })
      setAccessToken(data.access)
      originalRequest.headers = originalRequest.headers || {}
      originalRequest.headers.Authorization = `Bearer ${data.access}`
      return apiClient(originalRequest)
    } catch {
      try {
        useSessionStore.getState().clearSession()
      } catch {
        // Ignorar falha secundária.
      }
      return Promise.reject(error)
    }
  },
)
