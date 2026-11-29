import { randomBytes } from 'node:crypto'
import Order from '../models/Order.js'
import Point from '../models/Point.js'
import Seat from '../models/Seat.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { assertObjectId, sendSuccess } from '../utils/resourceUtils.js'
import { prepareCheckout } from '../utils/checkout.js'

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

const rollbackOrder = async ({
  order,
  userId,
  pointsDebited,
}) => {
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
  await attempt(() => Point.deleteMany({ order: order._id, user: userId }))
  if (pointsDebited > 0) {
    await attempt(async () => {
      const result = await User.updateOne(
        { _id: userId },
        { $inc: { poin: pointsDebited } },
      )
      if (result.matchedCount !== 1) {
        throw new Error('Pengguna untuk pengembalian poin tidak ditemukan')
      }
    })
  }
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
            bioskop: populatedSchedule.cinema?.nama || null,
            studio: populatedSchedule.studio?.nama || null,
          },
        }
      : {}),
  }
}

const withScheduleDetails = (query) =>
  query.populate({
    path: 'schedule',
    populate: [
      { path: 'movie', select: 'judul' },
      { path: 'cinema', select: 'nama' },
      { path: 'studio', select: 'nama' },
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

  let pointsDebited = 0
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

    if (quote.poinDipakai > 0) {
      const debit = await User.updateOne(
        { _id: req.user._id, poin: { $gte: quote.poinDipakai } },
        { $inc: { poin: -quote.poinDipakai } },
      )
      if (debit.matchedCount !== 1) {
        throw new AppError('Saldo poin tidak mencukupi', 400)
      }
      pointsDebited = quote.poinDipakai

      await Point.create({
        user: req.user._id,
        tipe: 'keluar',
        jumlah: quote.poinDipakai,
        keterangan: `Poin digunakan untuk tiket ${order.kodeTiket}`,
        order: order._id,
      })
    }
  } catch (error) {
    await rollbackOrder({
      order,
      userId: req.user._id,
      pointsDebited,
    })
    if (isSeatDuplicateError(error)) {
      throw new AppError('Kursi sudah dipesan', 409)
    }
    throw error
  }

  return sendSuccess(res, 201, 'Pemesanan berhasil dibuat', orderResponse(order))
}

export const listMyOrders = async (req, res) => {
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
  const order = await withScheduleDetails(Order.findById(id))
  if (!order) throw new AppError('Pesanan tidak ditemukan', 404)
  if (req.user.role !== 'admin' && !order.user.equals(req.user._id)) {
    throw new AppError('Akses ditolak. Pesanan ini milik pengguna lain.', 403)
  }
  return sendSuccess(res, 200, 'Detail pemesanan berhasil diambil', orderResponse(order))
}
