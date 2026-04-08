import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 180_000,  // 3 min for repo fetches
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message =
      err.response?.data?.detail ||
      err.response?.data?.error ||
      err.message ||
      'An unexpected error occurred'
    return Promise.reject(new Error(message))
  }
)

export const analyzeCode = (payload) => api.post('/analyze', payload)

export const analyzeRepo = (payload) => api.post('/analyze-repo', payload)

export default api
