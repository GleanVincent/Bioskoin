import { users as mockUsers } from '../data/mockData.js'
import api, { getResponseData, mockDelay, USE_MOCK } from './api.js'

const ACCOUNT_KEY = 'bioskoin_accounts'

const defaultAccounts = [
  ...mockUsers,
  { id: 'mock-customer', name: 'Pelanggan BIOSKOIN', email: 'pelanggan@mail.com', password: '123456', role: 'pelanggan', points: 12500 },
  { id: 'mock-admin', name: 'Administrator BIOSKOIN', email: 'admin@mail.com', password: '123456', role: 'admin', points: 0 },
]

const readAccounts = () => {
  const saved = localStorage.getItem(ACCOUNT_KEY)
  if (!saved) return structuredClone(defaultAccounts)
  const accounts = JSON.parse(saved)
  if (!Array.isArray(accounts)) throw new Error('Data akun mock tidak valid')
  return accounts
}

const publicUser = ({ password: _password, ...user }) => user

export const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('bioskoin_user'))
  } catch {
    return null
  }
}

export const saveSession = ({ token, user }) => {
  localStorage.setItem('bioskoin_token', token)
  localStorage.setItem('bioskoin_user', JSON.stringify(user))
}

export const saveCurrentUser = (user) => {
  localStorage.setItem('bioskoin_user', JSON.stringify(user))
}

export const login = async (email, password) => {
  if (!USE_MOCK) return getResponseData(api.post('/auth/login', { email, password }))

  await new Promise((resolve) => setTimeout(resolve, 600))
  const account = readAccounts().find(
    (item) =>
      item.email.toLowerCase() === String(email).trim().toLowerCase() &&
      (item.password || '123456') === password,
  )
  if (!account) throw new Error('Email atau password salah')
  return { token: `mock-jwt-${account.role}-${Date.now()}`, user: publicUser(account) }
}

export const register = async ({ name, email, password }) => {
  if (!USE_MOCK) return getResponseData(api.post('/auth/register', { name, email, password }))

  await new Promise((resolve) => setTimeout(resolve, 700))
  const accounts = readAccounts()
  const normalizedEmail = String(email).trim().toLowerCase()
  if (accounts.some((account) => account.email.toLowerCase() === normalizedEmail)) {
    throw new Error('Email sudah terdaftar')
  }

  const account = { id: `user-${Date.now()}`, name: name.trim(), email: normalizedEmail, password, role: 'pelanggan', points: 0 }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify([...accounts, account]))
  return { token: `mock-jwt-pelanggan-${Date.now()}`, user: publicUser(account) }
}

export const updateProfile = async (userId, profile) => {
  if (!USE_MOCK) return getResponseData(api.patch('/users/me', profile))

  const accounts = readAccounts()
  const normalizedEmail = String(profile.email).trim().toLowerCase()
  if (accounts.some((account) => account.id !== userId && account.email.toLowerCase() === normalizedEmail)) {
    throw new Error('Email sudah digunakan akun lain')
  }
  const index = accounts.findIndex((account) => account.id === userId)
  if (index < 0) throw new Error('Pengguna tidak ditemukan')

  accounts[index] = { ...accounts[index], name: profile.name.trim(), email: normalizedEmail }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(accounts))
  await mockDelay(null, 350)
  return publicUser(accounts[index])
}

export const changePassword = async (userId, { currentPassword, newPassword }) => {
  if (!USE_MOCK) return getResponseData(api.patch('/users/me/password', { currentPassword, newPassword }))

  const accounts = readAccounts()
  const index = accounts.findIndex((account) => account.id === userId)
  if (index < 0 || (accounts[index].password || '123456') !== currentPassword) {
    throw new Error('Password saat ini tidak sesuai')
  }
  accounts[index] = { ...accounts[index], password: newPassword }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(accounts))
  return mockDelay({ success: true }, 350)
}

export const updateMockPoints = (userId, points) => {
  if (!USE_MOCK) return
  const accounts = readAccounts()
  const index = accounts.findIndex((account) => account.id === userId)
  if (index < 0) throw new Error('Pengguna tidak ditemukan')
  accounts[index] = { ...accounts[index], points }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(accounts))
}

export const getMe = async () => {
  if (!USE_MOCK) return getResponseData(api.get('/auth/me'))
  return getStoredUser()
}

export const logout = () => {
  localStorage.removeItem('bioskoin_token')
  localStorage.removeItem('bioskoin_user')
}

const normalizeAdminUser = (user) => ({
  id: user.id,
  name: user.name ?? user.nama,
  email: user.email,
  role: user.role,
  points: user.points ?? user.poin ?? 0,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
})

export const getUsers = async () => {
  if (USE_MOCK) return mockDelay(readAccounts().map(publicUser))
  const users = await getResponseData(api.get('/admin/users'))
  return (Array.isArray(users) ? users : []).map(normalizeAdminUser)
}

export const getUserById = async (id) => {
  const users = await getUsers()
  return users.find((user) => user.id === id) || null
}
