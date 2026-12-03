import Movie from '../models/Movie.js'
import Promo from '../models/Promo.js'
import Schedule from '../models/Schedule.js'
import Studio from '../models/Studio.js'
import AppError from './AppError.js'
import {
  assertObjectId,
  ensureBody,
  rejectUnknownFields,
  requireNumber,
  requireText,
} from './resourceUtils.js'
import {
  isBookingOpen,
  isMovieShowingOnDate,
  isWithinBookingWindow,
  validateSeatSelection,
} from './bookingRules.js'
import { calculatePromoDiscount } from './promo.js'

const checkoutFields = ['scheduleId', 'kursi', 'kodePromo', 'gunakanPoin']

export const prepareCheckout = async (body, user, now = new Date()) => {
  ensureBody(body)
  rejectUnknownFields(body, checkoutFields)

  const scheduleId = assertObjectId(body.scheduleId, 'ID jadwal')
  const schedule = await Schedule.findById(scheduleId)
  if (!schedule) throw new AppError('Jadwal tidak ditemukan', 404)
  if (!isWithinBookingWindow(schedule.mulai, now)) {
    throw new AppError('Jadwal pemesanan hanya tersedia hari ini sampai 4 hari ke depan', 400)
  }
  if (!isBookingOpen(schedule.mulai, now)) {
    throw new AppError('Pemesanan ditutup 10 menit sebelum film dimulai', 400)
  }

  const movie = await Movie.findById(schedule.movie)
  if (!movie || !isMovieShowingOnDate(movie, schedule.mulai)) {
    throw new AppError('Film sudah tidak tayang pada jadwal ini', 400)
  }

  const studio = await Studio.findById(schedule.studio)
  if (!studio) throw new AppError('Studio jadwal tidak ditemukan', 404)
  const kursi = validateSeatSelection(body.kursi, studio)
  const subtotal = schedule.harga * kursi.length

  let kodePromo
  let promo
  let diskon = 0
  if (body.kodePromo !== undefined && body.kodePromo !== null && body.kodePromo !== '') {
    kodePromo = requireText(body.kodePromo, 'Kode promo', { max: 40 }).toUpperCase()
    promo = await Promo.findOne({ kode: kodePromo })
    if (!promo) throw new AppError('Kode promo tidak ditemukan atau tidak aktif', 400)
    diskon = calculatePromoDiscount(promo, {
      subtotal,
      seatCount: kursi.length,
      now,
    })
  }

  const poinDipakai = body.gunakanPoin === undefined
    ? 0
    : requireNumber(body.gunakanPoin, 'Poin yang digunakan', {
        min: 0,
        max: Number.MAX_SAFE_INTEGER,
        integer: true,
      })
  if (poinDipakai > (user.poin || 0)) {
    throw new AppError('Poin yang digunakan melebihi saldo', 400)
  }

  const totalSetelahPromo = subtotal - diskon
  if (poinDipakai > totalSetelahPromo) {
    throw new AppError('Poin yang digunakan tidak boleh melebihi total pesanan', 400)
  }

  return {
    schedule,
    studio,
    kursi,
    kodePromo,
    promo,
    hargaSatuan: schedule.harga,
    subtotal,
    diskon,
    poinDipakai,
    total: totalSetelahPromo - poinDipakai,
  }
}
