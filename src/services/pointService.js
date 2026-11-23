import { mockDelay } from './mockService.js'
import api from './api.js'
import { getResponseData, USE_MOCK } from './serviceMode.js'

const POINT_HISTORY_KEY = 'bioskoin_point_history'

const readPointHistory = () => {
  const saved = localStorage.getItem(POINT_HISTORY_KEY)
  if (!saved) return []

  const history = JSON.parse(saved)
  if (!Array.isArray(history)) {
    throw new Error('Data riwayat poin tidak valid')
  }
  return history
}

export const recordPointTransaction = ({ userId, amount, description, bookingCode = null }) => {
  if (!USE_MOCK) throw new Error('Riwayat poin dicatat oleh API saat transaksi diproses')
  if (!Number.isFinite(amount) || amount === 0) {
    throw new Error('Jumlah transaksi poin tidak valid')
  }
  const history = readPointHistory()
  const transaction = {
    id: `point-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    amount,
    direction: amount > 0 ? 'masuk' : 'keluar',
    description,
    bookingCode,
    createdAt: new Date().toISOString(),
  }
  history.push(transaction)
  localStorage.setItem(POINT_HISTORY_KEY, JSON.stringify(history))
  return transaction
}

export const getPointHistory = (userId) =>
  !USE_MOCK
    ? getResponseData(api.get('/points/history'))
    : mockDelay(
    readPointHistory()
      .filter((transaction) => transaction.userId === userId)
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt)),
    )
