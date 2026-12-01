import axios from 'axios'

export const USE_MOCK = import.meta.env?.VITE_USE_MOCK !== 'false'

const api = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('bioskoin_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const requestUrl = String(error.config?.url || '')
    const isAuthAttempt = requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register')
    if (status === 401 && !isAuthAttempt && typeof localStorage !== 'undefined') {
      localStorage.removeItem('bioskoin_token')
      localStorage.removeItem('bioskoin_user')
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('bioskoin:unauthorized'))
      }
    }
    const serverMessage = error.response?.data?.message
    if (serverMessage) {
      const wrappedError = new Error(serverMessage)
      wrappedError.status = status
      wrappedError.response = error.response
      return Promise.reject(wrappedError)
    }
    if (!error.response && error.message === 'Network Error') {
      return Promise.reject(new Error('Tidak dapat terhubung ke server backend. Pastikan server berjalan.'))
    }
    return Promise.reject(error)
  },
)

export default api

export const getResponseData = (request) =>
  request.then((response) => {
    const body = response.data
    return body?.success === true && Object.prototype.hasOwnProperty.call(body, 'data') ? body.data : body
  })

export const mockDelay = (result, delay = 250) =>
  new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(result)), delay)
  })

export const createMockResourceService = ({ storageKey, idPrefix, initialData }) => {
  const readAll = () => {
    const saved = localStorage.getItem(storageKey)
    if (!saved) return structuredClone(initialData)
    const items = JSON.parse(saved)
    if (!Array.isArray(items)) throw new Error(`Data ${storageKey} tidak valid`)
    return items
  }

  const writeAll = (items) => {
    localStorage.setItem(storageKey, JSON.stringify(items))
  }

  return {
    list: () => mockDelay(readAll()),
    getById: (id) => mockDelay(readAll().find((item) => item.id === id) || null),
    create: (input) => {
      const items = readAll()
      const item = { ...input, id: `${idPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }
      items.push(item)
      writeAll(items)
      return mockDelay(item)
    },
    update: (id, input) => {
      const items = readAll()
      const index = items.findIndex((item) => item.id === id)
      if (index < 0) throw new Error('Data yang ingin diubah tidak ditemukan')
      items[index] = { ...items[index], ...input, id }
      writeAll(items)
      return mockDelay(items[index])
    },
    remove: (id) => {
      const items = readAll()
      const nextItems = items.filter((item) => item.id !== id)
      if (nextItems.length === items.length) throw new Error('Data yang ingin dihapus tidak ditemukan')
      writeAll(nextItems)
      return mockDelay({ id, deleted: true })
    },
  }
}
