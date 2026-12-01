import Movie from '../models/Movie.js'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import {
  assertObjectId,
  ensureBody,
  rejectUnknownFields,
  sendSuccess,
} from '../utils/resourceUtils.js'
import { expirePendingOrders } from '../services/orderExpiration.js'

const orderStatuses = [
  'menunggu_pembayaran',
  'dibayar',
  'dibatalkan',
  'kedaluwarsa',
]
const paymentStatuses = ['berhasil', 'gagal']
const userFields = 'nama email role poin createdAt updatedAt'

const parsePagination = (query) => {
  const page = query.page === undefined ? 1 : Number(query.page)
  const limit = query.limit === undefined ? 10 : Number(query.limit)
  if (!Number.isInteger(page) || page < 1) {
    throw new AppError('page harus bilangan bulat positif', 400)
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError('limit harus bilangan bulat antara 1 dan 100', 400)
  }
  return { page, limit, skip: (page - 1) * limit }
}

const applyStatusFilter = (query, statuses, label, filter) => {
  if (query.status === undefined) return
  if (typeof query.status !== 'string' || !statuses.includes(query.status)) {
    throw new AppError(`status ${label} harus salah satu dari: ${statuses.join(', ')}`, 400)
  }
  filter.status = query.status
}

const getUtcDateRange = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError('tanggal harus berformat YYYY-MM-DD', 400)
  }
  const start = new Date(`${value}T00:00:00.000Z`)
  if (!Number.isFinite(start.getTime()) || start.toISOString().slice(0, 10) !== value) {
    throw new AppError('tanggal tidak valid', 400)
  }
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 1)
  return { $gte: start, $lt: end }
}

const applyDateFilter = (query, filter) => {
  if (query.tanggal !== undefined) {
    filter.createdAt = getUtcDateRange(query.tanggal)
  }
}

const userResponse = (user) => ({
  id: user._id.toString(),
  nama: user.nama,
  email: user.email,
  role: user.role,
  poin: user.poin,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
})

export const getAdminStats = async (req, res) => {
  const now = new Date()
  const startOfDay = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  ))
  const startOfNextDay = new Date(startOfDay)
  startOfNextDay.setUTCDate(startOfNextDay.getUTCDate() + 1)

  const [
    totalFilm,
    totalPengguna,
    pemesananHariIni,
    revenueResult,
    bestSellingMovies,
  ] = await Promise.all([
    Movie.countDocuments(),
    User.countDocuments(),
    Order.countDocuments({
      createdAt: { $gte: startOfDay, $lt: startOfNextDay },
    }),
    Payment.aggregate([
      { $match: { status: 'berhasil' } },
      { $group: { _id: null, total: { $sum: '$jumlah' } } },
    ]),
    Order.aggregate([
      { $match: { status: 'dibayar' } },
      {
        $group: {
          _id: '$schedule',
          jumlahPemesanan: { $sum: 1 },
          jumlahTiket: { $sum: { $size: { $ifNull: ['$kursi', []] } } },
        },
      },
      {
        $lookup: {
          from: 'schedules',
          localField: '_id',
          foreignField: '_id',
          as: 'schedule',
        },
      },
      { $unwind: '$schedule' },
      {
        $group: {
          _id: '$schedule.movie',
          jumlahPemesanan: { $sum: '$jumlahPemesanan' },
          jumlahTiket: { $sum: '$jumlahTiket' },
        },
      },
      {
        $lookup: {
          from: 'movies',
          localField: '_id',
          foreignField: '_id',
          as: 'movie',
        },
      },
      { $unwind: '$movie' },
      {
        $project: {
          _id: 0,
          movieId: '$_id',
          judul: '$movie.judul',
          jumlahPemesanan: 1,
          jumlahTiket: 1,
        },
      },
      { $sort: { jumlahTiket: -1, judul: 1 } },
      { $limit: 1 },
    ]),
  ])

  return sendSuccess(res, 200, 'Statistik admin berhasil diambil', {
    totalFilm,
    totalPengguna,
    pemesananHariIni,
    totalPendapatan: revenueResult[0]?.total || 0,
    filmTerlaris: bestSellingMovies[0] || null,
  })
}

export const listAdminOrders = async (req, res) => {
  await expirePendingOrders()
  const { page, limit, skip } = parsePagination(req.query)
  const filter = {}
  applyStatusFilter(req.query, orderStatuses, 'pesanan', filter)
  applyDateFilter(req.query, filter)

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .select('-__v')
      .populate({ path: 'user', select: 'nama email role' })
      .populate({
        path: 'schedule',
        populate: [
          { path: 'movie', select: 'judul' },
          { path: 'cinema', select: 'nama' },
          { path: 'studio', select: 'nama' },
        ],
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ])
  const items = orders.map((order) => ({
    id: order._id.toString(),
    user: order.user
      ? {
          id: order.user._id.toString(),
          nama: order.user.nama,
          email: order.user.email,
          role: order.user.role,
        }
      : null,
    schedule: order.schedule
      ? {
          id: order.schedule._id.toString(),
          mulai: order.schedule.mulai,
          selesai: order.schedule.selesai,
          film: order.schedule.movie?.judul || null,
          bioskop: order.schedule.cinema?.nama || null,
          studio: order.schedule.studio?.nama || null,
        }
      : null,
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
  }))

  return sendSuccess(res, 200, 'Daftar pesanan admin berhasil diambil', {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
}

export const listAdminPayments = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query)
  const filter = {}
  applyStatusFilter(req.query, paymentStatuses, 'pembayaran', filter)
  applyDateFilter(req.query, filter)

  const [payments, total] = await Promise.all([
    Payment.find(filter)
      .populate({ path: 'user', select: 'nama email' })
      .populate({
        path: 'order',
        select: 'kodeTiket status total schedule',
        populate: {
          path: 'schedule',
          select: 'movie',
          populate: { path: 'movie', select: 'judul' },
        },
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Payment.countDocuments(filter),
  ])
  const items = payments.map((payment) => ({
    id: payment._id.toString(),
    orderId: payment.order?._id.toString() || payment.order?.toString() || null,
    kodeTiket: payment.order?.kodeTiket || null,
    statusPesanan: payment.order?.status || null,
    movieTitle: payment.order?.schedule?.movie?.judul || null,
    user: payment.user
      ? {
          id: payment.user._id.toString(),
          nama: payment.user.nama,
          email: payment.user.email,
        }
      : null,
    metode: payment.metode,
    jumlah: payment.jumlah,
    status: payment.status,
    createdAt: payment.createdAt || null,
  }))

  return sendSuccess(res, 200, 'Daftar pembayaran admin berhasil diambil', {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
}

export const listAdminUsers = async (req, res) => {
  const users = await User.find()
    .select(userFields)
    .sort({ createdAt: -1, _id: -1 })
  return sendSuccess(res, 200, 'Daftar pengguna admin berhasil diambil', users.map(userResponse))
}

export const updateUserRole = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID pengguna')
  ensureBody(req.body)
  rejectUnknownFields(req.body, ['role'])
  if (!['pelanggan', 'admin'].includes(req.body.role)) {
    throw new AppError('role harus pelanggan atau admin', 400)
  }

  const user = await User.findByIdAndUpdate(
    id,
    { $set: { role: req.body.role } },
    { new: true, runValidators: true },
  ).select(userFields)
  if (!user) throw new AppError('Pengguna tidak ditemukan', 404)

  return sendSuccess(res, 200, 'Role pengguna berhasil diperbarui', userResponse(user))
}
