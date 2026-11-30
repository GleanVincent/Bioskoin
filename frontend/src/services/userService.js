import { users as mockUsers } from '../data/users.js'
import { mockDelay } from './mockService.js'
import api from './api.js'
import { getResponseData, USE_MOCK } from './serviceMode.js'

const defaultUsers = [
  ...mockUsers,
  { id: 'mock-customer', name: 'Pelanggan BIOSKOIN', email: 'pelanggan@mail.com', role: 'pelanggan', points: 12500 },
  { id: 'mock-admin', name: 'Administrator BIOSKOIN', email: 'admin@mail.com', role: 'admin', points: 0 },
]

export const getUsers = () => {
  if (!USE_MOCK) return getResponseData(api.get('/users'))
  const saved = localStorage.getItem('bioskoin_accounts')
  const accounts = saved ? JSON.parse(saved) : defaultUsers
  if (!Array.isArray(accounts)) throw new Error('Data pengguna mock tidak valid')
  const safeUsers = accounts.map(({ password: _password, ...user }) => user)
  return mockDelay(safeUsers)
}
export const getUserById = async (id) => {
  if (!USE_MOCK) return getResponseData(api.get(`/users/${id}`))
  return (await getUsers()).find((user) => user.id === id) || null
}
