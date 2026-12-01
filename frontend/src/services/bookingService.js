import { initialBookedSeats } from '../data/mockData.js'
import { getCancellationPoints, isBookingOpen, isScheduleInFuture } from '../utils/bookingRules.js'
import api, { getResponseData, mockDelay, USE_MOCK } from './api.js'

const BOOKINGS_KEY = 'bioskoin_bookings'
const POINT_HISTORY_KEY = 'bioskoin_point_history'

const readArray = (key, label) => {
  const saved = localStorage.getItem(key)
  if (!saved) return []
  const parsed = JSON.parse(saved)
  if (!Array.isArray(parsed)) throw new Error(label)
  return parsed
}

const readBookings = () => readArray(BOOKINGS_KEY, 'Data pesanan mock tidak valid')

const toLocalSchedule = (order) => {
  const jadwal = order.jadwal || order.schedule
  const start = jadwal?.mulai ? new Date(jadwal.mulai) : null
  const hasValidStart = start && !Number.isNaN(start.getTime())
  const date = hasValidStart
    ? `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`
    : (jadwal?.date || '')
  const time = hasValidStart
    ? `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`
    : (jadwal?.time || '')
  return {
    id: order.scheduleId || jadwal?.id || '',
    date,
    time,
    startTime: jadwal?.mulai || null,
    price: jadwal?.harga ?? order.hargaSatuan ?? 0,
  }
}

const adaptOrder = (order, fallback = {}) => {
  const schedule = order.jadwal || order.schedule ? toLocalSchedule(order) : (fallback.schedule || { id: order.scheduleId || '', date: '', time: '', price: order.hargaSatuan ?? 0 })
  const rawStatus = order.status
  const effectiveStatus = rawStatus === 'dibayar' && schedule.startTime && !isScheduleInFuture(schedule)
    ? 'selesai'
    : rawStatus
  const jadwal = order.jadwal || order.schedule
  return {
    id: order.id,
    code: order.kodeTiket,
    userId: order.user?.id || order.userId || fallback.userId || '',
    userName: order.user?.nama || order.user?.name || '',
    userEmail: order.user?.email || '',
    movie: jadwal?.film
      ? { title: jadwal.film, genre: jadwal.genre || [] }
      : (fallback.movie || { title: 'Film', genre: [] }),
    cinema: jadwal?.bioskop
      ? { name: jadwal.bioskop, city: jadwal.kota || '' }
      : (fallback.cinema || { name: 'BIOSKOIN', city: '' }),
    studio: jadwal?.studio
      ? { name: jadwal.studio, type: jadwal.tipeStudio || '' }
      : (fallback.studio || { name: 'Studio', type: '' }),
    schedule,
    seats: order.kursi || fallback.seats || [],
    subtotal: order.subtotal ?? fallback.subtotal ?? 0,
    promoDiscount: order.diskon ?? fallback.promoDiscount ?? 0,
    pointsUsed: order.poinDipakai ?? fallback.pointsUsed ?? 0,
    total: order.total ?? fallback.total ?? 0,
    promoCode: order.kodePromo || null,
    status: effectiveStatus,
    rawStatus,
    refundedPoints: rawStatus === 'dibatalkan' ? Math.floor((order.total || 0) * 0.5) : 0,
    createdAt: order.createdAt,
  }
}

export const payOrder = async (orderId, paymentMethod, fallback = {}) => {
  if (USE_MOCK) throw new Error('payOrder hanya digunakan pada mode API')
  const payResult = await getResponseData(api.post(`/orders/${orderId}/pay`, {
    metode: paymentMethod,
  }))
  return adaptOrder(payResult.order, fallback)
}

export const createBooking = async (payload) => {
  if (!USE_MOCK) {
    let orderId = payload.existingOrderId
    if (!orderId) {
      const order = await getResponseData(api.post('/orders', {
        scheduleId: payload.schedule.id,
        kursi: payload.seats,
        ...(payload.promo?.code ? { kodePromo: payload.promo.code } : {}),
        ...(payload.pointsUsed > 0 ? { gunakanPoin: payload.pointsUsed } : {}),
      }))
      orderId = order.id
    }
    try {
      return await payOrder(orderId, payload.paymentMethod, payload)
    } catch (error) {
      error.orderId = orderId
      throw error
    }
  }

  const bookings = readBookings()
  const occupiedSeats = new Set([
    ...(initialBookedSeats[payload.schedule.id] || []),
    ...bookings
      .filter((booking) => booking.schedule.id === payload.schedule.id && booking.status === 'dibayar')
      .flatMap((booking) => booking.seats),
  ])
  const conflictingSeat = payload.seats.find((seat) => occupiedSeats.has(seat))
  if (conflictingSeat) throw new Error(`Kursi ${conflictingSeat} sudah terisi. Silakan pilih kursi lain.`)

  const booking = {
    id: `booking-${Date.now()}`,
    code: `BKS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    status: 'dibayar',
    createdAt: new Date().toISOString(),
    ...payload,
  }
  bookings.push(booking)
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings))
  return mockDelay(booking)
}

const normalizeBookings = () =>
  readBookings()
    .map((booking) => ({
      ...booking,
      status: booking.status === 'dibayar' && !isScheduleInFuture(booking.schedule) ? 'selesai' : booking.status,
    }))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))

export const getAdminStats = () => {
  if (USE_MOCK) throw new Error('getAdminStats hanya digunakan pada mode API')
  return getResponseData(api.get('/admin/stats'))
}

export const getAdminBookings = async () => {
  if (USE_MOCK) return mockDelay(normalizeBookings())
  const result = await getResponseData(api.get('/admin/orders', { params: { limit: 100 } }))
  return (result?.items || []).map((order) => adaptOrder(order))
}

export const getBookingsByUser = async (userId) => {
  if (USE_MOCK) return (await getAdminBookings()).filter((booking) => booking.userId === userId)
  const orders = await getResponseData(api.get('/orders/me'))
  return (Array.isArray(orders) ? orders : []).map((order) => adaptOrder(order))
}

export const getTransactions = async () => {
  if (USE_MOCK) {
    return (await getAdminBookings()).map((booking) => ({
      id: booking.id,
      bookingCode: booking.code,
      userId: booking.userId,
      movieTitle: booking.movie.title,
      amount: booking.total,
      paymentMethod: booking.paymentMethod,
      status: booking.status,
      createdAt: booking.createdAt,
    }))
  }
  const result = await getResponseData(api.get('/admin/payments', { params: { limit: 100 } }))
  return (result?.items || []).map((payment) => ({
    id: payment.id,
    bookingCode: payment.kodeTiket || payment.orderId || '—',
    userId: payment.user?.id || '',
    userEmail: payment.user?.email || '—',
    movieTitle: payment.movieTitle || '—',
    paymentMethod: payment.metode,
    amount: payment.jumlah,
    status: payment.status,
    createdAt: payment.createdAt,
  }))
}

export const getBookingByCode = async (code) => {
  if (USE_MOCK) return mockDelay(readBookings().find((booking) => booking.code === code) || null)
  const order = await getResponseData(api.get(`/orders/code/${encodeURIComponent(code)}`))
  return order ? adaptOrder(order) : null
}

export const getBookedSeats = async (scheduleId) => {
  if (!USE_MOCK) {
    const layout = await getResponseData(api.get(`/schedules/${scheduleId}/seats`))
    if (Array.isArray(layout)) return layout
    return (layout?.baris || []).flatMap((row) =>
      (row.kursi || []).filter((seat) => seat.status !== 'tersedia').map((seat) => seat.kode),
    )
  }
  return mockDelay([
    ...new Set([
      ...(initialBookedSeats[scheduleId] || []),
      ...readBookings()
        .filter((booking) => booking.schedule.id === scheduleId && booking.status === 'dibayar')
        .flatMap((booking) => booking.seats),
    ]),
  ])
}

export const cancelBooking = async (booking) => {
  if (!booking) return Promise.reject(new Error('Tiket tidak ditemukan'))
  if (!USE_MOCK) {
    const result = await getResponseData(api.patch(`/orders/${booking.id}/cancel`))
    const refundedPoints = result?.poinRefund ?? 0
    return {
      booking: {
        ...adaptOrder(result.order, booking),
        refundedPoints,
      },
      refundedPoints,
    }
  }

  const bookings = readBookings()
  const index = bookings.findIndex((item) => item.code === booking.code)
  if (index < 0) return Promise.reject(new Error('Tiket tidak ditemukan'))
  if (bookings[index].status !== 'dibayar' || !isScheduleInFuture(bookings[index].schedule)) {
    return Promise.reject(new Error('Pesanan ini sudah tidak dapat dibatalkan'))
  }

  const points = getCancellationPoints(bookings[index].subtotal ?? bookings[index].total)
  bookings[index] = { ...bookings[index], status: 'dibatalkan', refundedPoints: points, cancelledAt: new Date().toISOString() }
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings))
  return mockDelay({ booking: bookings[index], refundedPoints: points })
}

export const recordPointTransaction = ({ userId, amount, description, bookingCode = null }) => {
  if (!USE_MOCK) throw new Error('Riwayat poin dicatat oleh API saat transaksi diproses')
  if (!Number.isFinite(amount) || amount === 0) throw new Error('Jumlah transaksi poin tidak valid')
  const history = readArray(POINT_HISTORY_KEY, 'Data riwayat poin tidak valid')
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

export const getPointHistory = async (userId) => {
  if (!USE_MOCK) {
    const data = await getResponseData(api.get('/points/me'))
    return (data?.riwayat || []).map((entry) => ({
      id: entry.id,
      amount: entry.tipe === 'keluar' ? -entry.jumlah : entry.jumlah,
      direction: entry.tipe,
      description: entry.keterangan,
      bookingCode: entry.kodeTiket || entry.orderId || null,
      createdAt: entry.createdAt,
    }))
  }
  return mockDelay(
    readArray(POINT_HISTORY_KEY, 'Data riwayat poin tidak valid')
      .filter((transaction) => transaction.userId === userId)
      .sort((first, second) => second.createdAt.localeCompare(first.createdAt)),
  )
}

export { isBookingOpen }
