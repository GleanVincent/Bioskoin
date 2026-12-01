import { randomBytes } from 'node:crypto'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import Point from '../models/Point.js'
import Schedule from '../models/Schedule.js'
import Seat from '../models/Seat.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import {
  assertObjectId,
  ensureBody,
  rejectUnknownFields,
  requireText,
  sendSuccess,
} from '../utils/resourceUtils.js'
import { isBookingOpen } from '../utils/bookingRules.js'
import { prepareCheckout } from '../utils/checkout.js'
import { expirePendingOrders, orderPaymentWindowMs } from '../services/orderExpiration.js'

const orderStatuses = [
  'menunggu_pembayaran',
  'dibayar',
  'dibatalkan',
  'kedaluwarsa',
]

const createOrderWithTicketCode = async (value) => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await Order.create({
        ...value,
        kodeTiket: `BKS-${randomBytes(8).toString('hex').toUpperCase()}`,
      })
    } catch (error) {
      if (error.code !== 11000 || error.keyPattern?.kodeTiket === undefined) {
        throw error
      }
    }
  }
  throw new AppError('Gagal membuat kode tiket unik', 500)
}

const rollbackOrder = async (order) => {
  const failures = []
  const attempt = async (operation) => {
    try {
      await operation()
    } catch (error) {
      failures.push(error)
    }
  }

  await attempt(() => Seat.updateMany(
    { schedule: order.schedule, order: order._id },
    { $set: { status: 'tersedia' }, $unset: { order: 1 } },
  ))
  await attempt(() => Order.deleteOne({ _id: order._id }))

  if (failures.length > 0) {
    console.error('Rollback pemesanan gagal:', failures)
    throw new AppError('Pemesanan gagal dan pemulihan data memerlukan pemeriksaan', 500)
  }
}

const isSeatDuplicateError = (error) =>
  error.code === 11000 &&
  error.keyPattern?.schedule !== undefined &&
  (error.keyPattern?.kode !== undefined || error.keyPattern?.kursi !== undefined)

const isRollbackPoint = async (userId, amount) => {
  const result = await User.updateOne(
    { _id: userId },
    { $inc: { poin: amount } },
  )
  if (result.matchedCount !== 1) {
    throw new Error('Pengguna untuk pemulihan poin tidak ditemukan')
  }
}

const rollbackPayment = async ({
  payment,
  order,
  userId,
  pointsDebited,
  pointEntry,
}) => {
  const failures = []
  const attempt = async (operation) => {
    try {
      await operation()
    } catch (error) {
      failures.push(error)
    }
  }

  if (pointEntry) {
    await attempt(() => Point.deleteOne({ _id: pointEntry._id }))
  }
  if (pointsDebited > 0) {
    await attempt(() => isRollbackPoint(userId, pointsDebited))
  }
  await attempt(() => Payment.deleteOne({ _id: payment._id }))

  if (failures.length > 0) {
    console.error('Rollback pembayaran gagal:', failures)
    throw new AppError('Pembayaran gagal dan pemulihan data memerlukan pemeriksaan', 500)
  }
}

const rollbackCancellation = async ({
  order,
  userId,
  pointsCredited,
  pointEntry,
}) => {
  const failures = []
  const attempt = async (operation) => {
    try {
      await operation()
    } catch (error) {
      failures.push(error)
    }
  }

  if (pointEntry) {
    await attempt(() => Point.deleteOne({ _id: pointEntry._id }))
  }
  if (pointsCredited > 0) {
    await attempt(async () => {
      const result = await User.updateOne(
        { _id: userId, poin: { $gte: pointsCredited } },
        { $inc: { poin: -pointsCredited } },
      )
      if (result.matchedCount !== 1) {
        throw new Error('Poin pembatalan tidak dapat dipulihkan')
      }
    })
  }
  await attempt(async () => {
    const result = await Order.updateOne(
      { _id: order._id, status: 'dibatalkan' },
      { $set: { status: 'dibayar' } },
    )
    if (result.matchedCount !== 1) {
      throw new Error('Status order tidak dapat dipulihkan ke dibayar')
    }
  })

  if (failures.length > 0) {
    console.error('Rollback pembatalan gagal:', failures)
    throw new AppError('Pembatalan gagal dan pemulihan data memerlukan pemeriksaan', 500)
  }
}

const idOf = (value) => (value?._id ? value._id.toString() : value.toString())

const orderResponse = (order) => {
  const populatedSchedule = order.schedule?.mulai instanceof Date ? order.schedule : null
  const scheduleId = idOf(order.schedule)
  return {
    id: order._id.toString(),
    userId: idOf(order.user),
    scheduleId,
    kursi: order.kursi,
    hargaSatuan: order.hargaSatuan,
    subtotal: order.subtotal,
    diskon: order.diskon,
    poinDipakai: order.poinDipakai,
    total: order.total,
    status: order.status,
    kodeTiket: order.kodeTiket,
    kodePromo: order.kodePromo || null,
    createdAt: order.createdAt,
    ...(populatedSchedule
      ? {
          jadwal: {
            mulai: populatedSchedule.mulai,
            selesai: populatedSchedule.selesai,
            harga: populatedSchedule.harga,
            film: populatedSchedule.movie?.judul || null,
            genre: populatedSchedule.movie?.genre || [],
            bioskop: populatedSchedule.cinema?.nama || null,
            kota: populatedSchedule.cinema?.kota || null,
            studio: populatedSchedule.studio?.nama || null,
            tipeStudio: populatedSchedule.studio?.tipe || null,
          },
        }
      : {}),
  }
}

const withScheduleDetails = (query) =>
  query.populate({
    path: 'schedule',
    populate: [
      { path: 'movie', select: 'judul genre' },
      { path: 'cinema', select: 'nama kota' },
      { path: 'studio', select: 'nama tipe' },
    ],
  })

export const createOrder = async (req, res) => {
  const quote = await prepareCheckout(req.body, req.user)
  const order = await createOrderWithTicketCode({
    user: req.user._id,
    schedule: quote.schedule._id,
    kursi: quote.kursi,
    hargaSatuan: quote.hargaSatuan,
    subtotal: quote.subtotal,
    diskon: quote.diskon,
    poinDipakai: quote.poinDipakai,
    total: quote.total,
    status: 'menunggu_pembayaran',
    ...(quote.kodePromo ? { kodePromo: quote.kodePromo } : {}),
  })

  try {
    for (const kode of [...quote.kursi].sort()) {
      const result = await Seat.updateOne(
        {
          schedule: quote.schedule._id,
          kode,
          status: 'tersedia',
        },
        {
          $set: {
            status: 'dipesan',
            order: order._id,
          },
        },
        { upsert: true, runValidators: true },
      )
      if (result.matchedCount !== 1 && result.upsertedCount !== 1) {
        throw new AppError('Kursi sudah dipesan', 409)
      }
    }
  } catch (error) {
    await rollbackOrder(order)
    if (isSeatDuplicateError(error)) {
      throw new AppError('Kursi sudah dipesan', 409)
    }
    throw error
  }

  return sendSuccess(res, 201, 'Pemesanan berhasil dibuat', orderResponse(order))
}

export const listMyOrders = async (req, res) => {
  await expirePendingOrders()
  const filter = { user: req.user._id }
  if (req.query.status !== undefined) {
    if (!orderStatuses.includes(req.query.status)) {
      throw new AppError(`Status harus salah satu dari: ${orderStatuses.join(', ')}`, 400)
    }
    filter.status = req.query.status
  }

  const orders = await withScheduleDetails(
    Order.find(filter).sort({ createdAt: -1 }),
  )
  return sendSuccess(res, 200, 'Riwayat pemesanan berhasil diambil', orders.map(orderResponse))
}

export const getOrder = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID pesanan')
  await expirePendingOrders(new Date(), id)
  const order = await withScheduleDetails(Order.findById(id))
  if (!order) throw new AppError('Pesanan tidak ditemukan', 404)
  if (req.user.role !== 'admin' && !order.user.equals(req.user._id)) {
    throw new AppError('Akses ditolak. Pesanan ini milik pengguna lain.', 403)
  }
  return sendSuccess(res, 200, 'Detail pemesanan berhasil diambil', orderResponse(order))
}

export const getOrderByTicketCode = async (req, res) => {
  const kodeTiket = requireText(req.params.code, 'Kode tiket', { max: 64 }).toUpperCase()
  const found = await Order.findOne({ kodeTiket }).select('_id')
  if (!found) throw new AppError('Pesanan tidak ditemukan', 404)
  await expirePendingOrders(new Date(), found._id)
  const order = await withScheduleDetails(Order.findById(found._id))
  if (!order) throw new AppError('Pesanan tidak ditemukan', 404)
  if (req.user.role !== 'admin' && !order.user.equals(req.user._id)) {
    throw new AppError('Akses ditolak. Pesanan ini milik pengguna lain.', 403)
  }
  return sendSuccess(res, 200, 'Detail pemesanan berhasil diambil', orderResponse(order))
}

export const payOrder = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID pesanan')
  ensureBody(req.body)
  rejectUnknownFields(req.body, ['metode'])
  const metode = requireText(req.body.metode, 'Metode pembayaran', { max: 50 })
  const now = new Date()
  await expirePendingOrders(now, id)

  const order = await Order.findById(id)
  if (!order) throw new AppError('Pesanan tidak ditemukan', 404)
  if (!order.user.equals(req.user._id)) {
    throw new AppError('Akses ditolak. Pesanan ini milik pengguna lain.', 403)
  }
  if (order.status !== 'menunggu_pembayaran') {
    throw new AppError('Pesanan tidak lagi menunggu pembayaran', 409)
  }

  const schedule = await Schedule.findById(order.schedule)
  if (!schedule) throw new AppError('Jadwal pesanan tidak ditemukan', 404)
  if (!isBookingOpen(schedule.mulai, now)) {
    throw new AppError('Jadwal sudah ditutup untuk pembayaran', 400)
  }

  const paymentDeadline = new Date(now.getTime() - orderPaymentWindowMs)
  if (order.createdAt <= paymentDeadline) {
    await expirePendingOrders(now, id)
    throw new AppError('Batas pembayaran 15 menit telah berakhir', 409)
  }

  const payment = await Payment.create({
    order: order._id,
    user: req.user._id,
    metode,
    jumlah: order.total,
    status: 'berhasil',
  })
  let pointsDebited = 0
  let pointEntry

  try {
    if (order.poinDipakai > 0) {
      const debit = await User.updateOne(
        { _id: req.user._id, poin: { $gte: order.poinDipakai } },
        { $inc: { poin: -order.poinDipakai } },
      )
      if (debit.matchedCount !== 1) {
        throw new AppError('Saldo poin tidak mencukupi untuk membayar pesanan', 400)
      }
      pointsDebited = order.poinDipakai

      pointEntry = await Point.create({
        user: req.user._id,
        tipe: 'keluar',
        jumlah: order.poinDipakai,
        keterangan: `Poin digunakan untuk tiket ${order.kodeTiket}`,
        order: order._id,
      })
    }

    const paidOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        user: req.user._id,
        status: 'menunggu_pembayaran',
        createdAt: { $gt: paymentDeadline },
      },
      { $set: { status: 'dibayar' } },
      { new: true },
    )
    if (!paidOrder) {
      throw new AppError('Pesanan tidak lagi menunggu pembayaran', 409)
    }

    return sendSuccess(res, 200, 'Pembayaran simulasi berhasil', {
      payment: {
        id: payment._id.toString(),
        orderId: order._id.toString(),
        metode: payment.metode,
        jumlah: payment.jumlah,
        status: payment.status,
      },
      order: orderResponse(paidOrder),
    })
  } catch (error) {
    await rollbackPayment({
      payment,
      order,
      userId: req.user._id,
      pointsDebited,
      pointEntry,
    })
    throw error
  }
}

export const cancelOrder = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID pesanan')
  await expirePendingOrders(new Date(), id)

  const order = await Order.findById(id)
  if (!order) throw new AppError('Pesanan tidak ditemukan', 404)
  if (!order.user.equals(req.user._id)) {
    throw new AppError('Akses ditolak. Pesanan ini milik pengguna lain.', 403)
  }
  if (order.status !== 'dibayar') {
    throw new AppError('Hanya pesanan yang sudah dibayar dapat dibatalkan', 409)
  }

  const schedule = await Schedule.findById(order.schedule)
  if (!schedule) throw new AppError('Jadwal pesanan tidak ditemukan', 404)
  if (schedule.mulai.getTime() <= Date.now()) {
    throw new AppError('Pesanan tidak dapat dibatalkan setelah film dimulai', 400)
  }

  const payment = await Payment.findOne({
    order: order._id,
    status: 'berhasil',
  }).sort({ _id: -1 })
  if (!payment) throw new AppError('Data pembayaran pesanan tidak ditemukan', 409)

  const heldSeats = await Seat.countDocuments({
    schedule: order.schedule,
    order: order._id,
    status: 'dipesan',
  })
  if (heldSeats !== order.kursi.length) {
    throw new AppError('Data kursi pesanan tidak konsisten dan tidak dapat dibatalkan', 409)
  }

  const cancelledOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      user: req.user._id,
      status: 'dibayar',
    },
    { $set: { status: 'dibatalkan' } },
    { new: true },
  )
  if (!cancelledOrder) {
    throw new AppError('Pesanan sudah diproses dan tidak dapat dibatalkan lagi', 409)
  }

  const poinRefund = Math.floor(payment.jumlah * 0.5)
  let pointsCredited = 0
  let pointEntry
  try {
    if (poinRefund > 0) {
      const credit = await User.updateOne(
        { _id: req.user._id },
        { $inc: { poin: poinRefund } },
      )
      if (credit.matchedCount !== 1) {
        throw new AppError('Pengguna untuk pengembalian poin tidak ditemukan', 404)
      }
      pointsCredited = poinRefund
      pointEntry = await Point.create({
        user: req.user._id,
        tipe: 'masuk',
        jumlah: poinRefund,
        keterangan: `Pengembalian 50% pembatalan tiket ${order.kodeTiket}`,
        order: order._id,
      })
    }
  } catch (error) {
    await rollbackCancellation({
      order,
      userId: req.user._id,
      pointsCredited,
      pointEntry,
    })
    throw error
  }

  try {
    const released = await Seat.updateMany(
      { schedule: order.schedule, order: order._id, status: 'dipesan' },
      { $set: { status: 'tersedia' }, $unset: { order: 1 } },
    )
    if (released.matchedCount !== heldSeats) {
      const stillHeld = await Seat.countDocuments({
        schedule: order.schedule,
        order: order._id,
        status: 'dipesan',
      })
      if (stillHeld !== 0) throw new Error('Jumlah kursi yang dilepas tidak sesuai')
    }
  } catch (error) {
    const stillHeld = await Seat.countDocuments({
      schedule: order.schedule,
      order: order._id,
      status: 'dipesan',
    })
    if (stillHeld === 0) {
      return sendSuccess(res, 200, 'Pesanan berhasil dibatalkan', {
        order: orderResponse(cancelledOrder),
        poinRefund,
      })
    }
    console.error('Pesanan dibatalkan tetapi pelepasan kursi gagal:', error)
    throw new AppError(
      'Pembatalan tercatat, tetapi pelepasan kursi belum berhasil. Sistem akan mencoba ulang.',
      500,
    )
  }

  return sendSuccess(res, 200, 'Pesanan berhasil dibatalkan', {
    order: orderResponse(cancelledOrder),
    poinRefund,
  })
}
