import { Order, Promo, Schedule, Seat, Studio } from './models.js'
import {
  AppError,
  assertObjectId,
  ensureBody,
  rejectUnknownFields,
  requireNumber,
  requireText,
} from './helpers.js'

export const bookingCutoffMs = 10 * 60 * 1000
export const orderPaymentWindowMs = 15 * 60 * 1000

const localMidnight = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate())

export const isBookingOpen = (startsAt, now = new Date()) => {
  const startTime = new Date(startsAt).getTime()
  return Number.isFinite(startTime) && startTime - now.getTime() >= bookingCutoffMs
}

export const isWithinBookingWindow = (startsAt, now = new Date()) => {
  const start = new Date(startsAt)
  if (!Number.isFinite(start.getTime())) return false
  const today = localMidnight(now)
  const lastDay = new Date(today)
  lastDay.setDate(lastDay.getDate() + 4)
  const scheduleDay = localMidnight(start)
  return scheduleDay >= today && scheduleDay <= lastDay
}

export const validateSeatSelection = (kursi, studio) => {
  if (!Array.isArray(kursi) || kursi.length < 1 || kursi.length > 6) {
    throw new AppError('Pilih 1 sampai 6 kursi', 400)
  }

  const normalized = kursi.map((seat) => {
    if (typeof seat !== 'string' || seat.trim() === '') {
      throw new AppError('Kode kursi harus berupa teks', 400)
    }
    return seat.trim().toUpperCase()
  })

  if (new Set(normalized).size !== normalized.length) {
    throw new AppError('Kursi tidak boleh duplikat', 400)
  }

  for (const seat of normalized) {
    const match = /^([A-Z])([1-9]|[12]\d|30)$/.exec(seat)
    if (!match) throw new AppError(`Kode kursi ${seat} tidak valid`, 400)

    const rowIndex = match[1].charCodeAt(0) - 65
    const column = Number(match[2])
    if (rowIndex >= studio.jumlahBaris || column > studio.jumlahKolom) {
      throw new AppError(`Kursi ${seat} tidak tersedia di studio ini`, 400)
    }
  }

  return normalized
}

export const calculatePromoDiscount = (promo, { subtotal, seatCount, now = new Date() }) => {
  if (!promo || promo.aktif !== true) {
    throw new AppError('Kode promo tidak ditemukan atau tidak aktif', 400)
  }

  const validFrom = new Date(promo.berlakuDari).getTime()
  const validUntil = new Date(promo.berlakuSampai).getTime()
  if (
    !Number.isFinite(validFrom) ||
    !Number.isFinite(validUntil) ||
    now.getTime() < validFrom ||
    now.getTime() > validUntil
  ) {
    throw new AppError('Promo belum berlaku atau sudah kedaluwarsa', 400)
  }
  if (seatCount < promo.minKursi) {
    throw new AppError(`Promo berlaku minimal untuk ${promo.minKursi} kursi`, 400)
  }

  const hargaSatuan = seatCount > 0 ? subtotal / seatCount : 0
  let discount
  switch (promo.tipe) {
    case 'potongan_persen':
    case 'bundling':
      discount = Math.floor((subtotal * promo.nilai) / 100)
      break
    case 'potongan_nominal':
      discount = Math.min(subtotal, promo.nilai)
      break
    case 'buy1get1':
      discount = Math.floor(seatCount / 2) * hargaSatuan
      break
    case 'buy2get1':
      discount = Math.floor(seatCount / 3) * hargaSatuan
      break
    default:
      throw new AppError('Jenis promo tidak didukung', 400)
  }

  return Math.min(subtotal, Math.max(0, Math.floor(discount)))
}

export const prepareCheckout = async (body, user, now = new Date()) => {
  ensureBody(body)
  rejectUnknownFields(body, ['scheduleId', 'kursi', 'kodePromo', 'gunakanPoin'])

  const scheduleId = assertObjectId(body.scheduleId, 'ID jadwal')
  const schedule = await Schedule.findById(scheduleId)
  if (!schedule) throw new AppError('Jadwal tidak ditemukan', 404)
  if (!isWithinBookingWindow(schedule.mulai, now)) {
    throw new AppError('Jadwal pemesanan hanya tersedia hari ini sampai 4 hari ke depan', 400)
  }
  if (!isBookingOpen(schedule.mulai, now)) {
    throw new AppError('Pemesanan ditutup 10 menit sebelum film dimulai', 400)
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
    diskon = calculatePromoDiscount(promo, { subtotal, seatCount: kursi.length, now })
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

export const expirePendingOrders = async (now = new Date(), orderId) => {
  const cutoff = new Date(now.getTime() - orderPaymentWindowMs)
  const orderFilter = orderId ? { _id: orderId } : {}
  const pendingOrders = await Order.find({
    ...orderFilter,
    status: 'menunggu_pembayaran',
    createdAt: { $lte: cutoff },
  }).select('_id schedule').lean()

  let expiredCount = 0
  for (const order of pendingOrders) {
    const result = await Order.updateOne(
      { _id: order._id, status: 'menunggu_pembayaran', createdAt: { $lte: cutoff } },
      { $set: { status: 'kedaluwarsa' } },
    )
    if (result.modifiedCount === 1) expiredCount += 1
  }

  const expiredOrders = await Order.find({ ...orderFilter, status: 'kedaluwarsa' })
    .select('_id schedule')
    .lean()
  for (const order of expiredOrders) {
    await Seat.updateMany(
      { schedule: order.schedule, order: order._id, status: 'dipesan' },
      { $set: { status: 'tersedia' }, $unset: { order: 1 } },
    )
  }

  return expiredCount
}
