import { mockDelay } from './mockService.js'
import { getCancellationPoints, isBookingOpen, isScheduleInFuture } from '../utils/bookingRules.js'
import { initialBookedSeats } from '../data/bookedSeats.js'
import api from './api.js'
import { getResponseData, USE_MOCK } from './serviceMode.js'

const BOOKINGS_KEY = 'bioskoin_bookings'

const readBookings = () => {
  const saved = localStorage.getItem(BOOKINGS_KEY)
  if (!saved) return []

  const bookings = JSON.parse(saved)
  if (!Array.isArray(bookings)) {
    throw new Error('Data pesanan mock tidak valid')
  }
  return bookings
}

export const createBooking = async (payload) => {
  if (!USE_MOCK) {
    return getResponseData(api.post('/orders', {
      scheduleId: payload.schedule.id,
      seats: payload.seats,
      promoCode: payload.promo?.code || null,
      pointsToUse: payload.pointsUsed || 0,
      paymentMethod: payload.paymentMethod,
    }))
  }
  const bookings = readBookings()
  const occupiedSeats = new Set([
    ...(initialBookedSeats[payload.schedule.id] || []),
    ...bookings
      .filter((booking) => booking.schedule.id === payload.schedule.id && booking.status === 'dibayar')
      .flatMap((booking) => booking.seats),
  ])
  const conflictingSeat = payload.seats.find((seat) => occupiedSeats.has(seat))
  if (conflictingSeat) {
    throw new Error(`Kursi ${conflictingSeat} sudah terisi. Silakan pilih kursi lain.`)
  }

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
      status: booking.status === 'dibayar' && !isScheduleInFuture(booking.schedule)
        ? 'selesai'
        : booking.status,
    }))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt))

export const getAdminBookings = () =>
  USE_MOCK ? mockDelay(normalizeBookings()) : getResponseData(api.get('/orders'))

export const getBookingsByUser = async (userId) => {
  if (!USE_MOCK) return getResponseData(api.get('/orders/me'))
  return (await getAdminBookings()).filter((booking) => booking.userId === userId)
}

export const getTransactions = async () =>
  USE_MOCK
    ? (await getAdminBookings()).map((booking) => ({
      id: booking.id,
      bookingCode: booking.code,
      userId: booking.userId,
      movieTitle: booking.movie.title,
      amount: booking.total,
      paymentMethod: booking.paymentMethod,
      status: booking.status,
      createdAt: booking.createdAt,
    }))
    : getResponseData(api.get('/transactions'))

export const getBookingByCode = (code) =>
  USE_MOCK
    ? mockDelay(readBookings().find((booking) => booking.code === code) || null)
    : getResponseData(api.get(`/tickets/${encodeURIComponent(code)}`))

export const getBookedSeats = (scheduleId) =>
  !USE_MOCK
    ? getResponseData(api.get(`/schedules/${scheduleId}/seats`))
    : mockDelay([
    ...new Set([
      ...(initialBookedSeats[scheduleId] || []),
      ...readBookings()
        .filter((booking) => booking.schedule.id === scheduleId && booking.status === 'dibayar')
        .flatMap((booking) => booking.seats),
    ]),
  ])

export const cancelBooking = async (booking) => {
  if (!booking) return Promise.reject(new Error('Tiket tidak ditemukan'))
  if (!USE_MOCK) return getResponseData(api.patch(`/orders/${booking.id}/cancel`))
  const bookings = readBookings()
  const index = bookings.findIndex((item) => item.code === booking.code)
  if (index < 0) return Promise.reject(new Error('Tiket tidak ditemukan'))
  if (bookings[index].status !== 'dibayar' || !isScheduleInFuture(bookings[index].schedule)) {
    return Promise.reject(new Error('Pesanan ini sudah tidak dapat dibatalkan'))
  }
  const points = getCancellationPoints(bookings[index].subtotal ?? bookings[index].total)
  bookings[index] = {
    ...bookings[index],
    status: 'dibatalkan',
    refundedPoints: points,
    cancelledAt: new Date().toISOString(),
  }
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings))
  return mockDelay({ booking: bookings[index], refundedPoints: points })
}

export { isBookingOpen }
