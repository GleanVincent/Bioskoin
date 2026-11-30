import { Router } from 'express'
import { body, param, query } from 'express-validator'
import { expirePendingOrders } from '../booking.js'
import {
  AppError,
  assertObjectId,
  asyncHandler,
  ensureBody,
  parsePagination,
  rejectUnknownFields,
  sendSuccess,
} from '../helpers.js'
import { adminOnly, validateRequest } from '../middleware.js'
import { Movie, Order, Payment, User } from '../models.js'

const router = Router()
const orderStatuses = ['menunggu_pembayaran', 'dibayar', 'dibatalkan', 'kedaluwarsa']
const paymentStatuses = ['berhasil', 'gagal']
const userFields = 'nama email role poin createdAt updatedAt'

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

const buildFilter = (queryData, statuses, label) => {
  const filter = {}
  if (queryData.status !== undefined) {
    if (typeof queryData.status !== 'string' || !statuses.includes(queryData.status)) {
      throw new AppError(`status ${label} harus salah satu dari: ${statuses.join(', ')}`, 400)
    }
    filter.status = queryData.status
  }
  if (queryData.tanggal !== undefined) filter.createdAt = getUtcDateRange(queryData.tanggal)
  return filter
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

const sharedListQuery = (statuses, label) => [
  query('status').optional().isIn(statuses).withMessage(`status ${label} tidak valid`),
  query('tanggal').optional().isISO8601({ strict: true, strictSeparator: true }).withMessage('tanggal harus berformat YYYY-MM-DD'),
  query('page').optional().isInt({ min: 1 }).withMessage('page harus bilangan bulat positif'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit harus bilangan bulat antara 1 dan 100'),
]

router.use(...adminOnly)

router.get('/stats', asyncHandler(async (_req, res) => {
  const now = new Date()
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const startOfNextDay = new Date(startOfDay)
  startOfNextDay.setUTCDate(startOfNextDay.getUTCDate() + 1)

  const [totalFilm, totalPengguna, pemesananHariIni, revenueResult, bestSellingMovies] = await Promise.all([
    Movie.countDocuments(),
    User.countDocuments(),
    Order.countDocuments({ createdAt: { $gte: startOfDay, $lt: startOfNextDay } }),
    Payment.aggregate([{ $match: { status: 'berhasil' } }, { $group: { _id: null, total: { $sum: '$jumlah' } } }]),
    Order.aggregate([
      { $match: { status: 'dibayar' } },
      { $group: { _id: '$schedule', jumlahPemesanan: { $sum: 1 }, jumlahTiket: { $sum: { $size: { $ifNull: ['$kursi', []] } } } } },
      { $lookup: { from: 'schedules', localField: '_id', foreignField: '_id', as: 'schedule' } },
      { $unwind: '$schedule' },
      { $group: { _id: '$schedule.movie', jumlahPemesanan: { $sum: '$jumlahPemesanan' }, jumlahTiket: { $sum: '$jumlahTiket' } } },
      { $lookup: { from: 'movies', localField: '_id', foreignField: '_id', as: 'movie' } },
      { $unwind: '$movie' },
      { $project: { _id: 0, movieId: '$_id', judul: '$movie.judul', jumlahPemesanan: 1, jumlahTiket: 1 } },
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
}))

router.get('/orders', validateRequest({ query: sharedListQuery(orderStatuses, 'pesanan') }), asyncHandler(async (req, res) => {
  await expirePendingOrders()
  const { page, limit, skip } = parsePagination(req.query)
  const filter = buildFilter(req.query, orderStatuses, 'pesanan')

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .select('-__v')
      .populate({ path: 'user', select: 'nama email role' })
      .populate({
        path: 'schedule',
        populate: [{ path: 'movie', select: 'judul' }, { path: 'cinema', select: 'nama' }, { path: 'studio', select: 'nama' }],
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ])

  const items = orders.map((order) => ({
    id: order._id.toString(),
    user: order.user ? { id: order.user._id.toString(), nama: order.user.nama, email: order.user.email, role: order.user.role } : null,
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
}))

router.get('/payments', validateRequest({ query: sharedListQuery(paymentStatuses, 'pembayaran') }), asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query)
  const filter = buildFilter(req.query, paymentStatuses, 'pembayaran')

  const [payments, total] = await Promise.all([
    Payment.find(filter).populate({ path: 'user', select: 'nama email' }).populate({ path: 'order', select: 'kodeTiket status total' }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
    Payment.countDocuments(filter),
  ])

  const items = payments.map((payment) => ({
    id: payment._id.toString(),
    orderId: payment.order?._id.toString() || payment.order?.toString() || null,
    kodeTiket: payment.order?.kodeTiket || null,
    statusPesanan: payment.order?.status || null,
    user: payment.user ? { id: payment.user._id.toString(), nama: payment.user.nama, email: payment.user.email } : null,
    metode: payment.metode,
    jumlah: payment.jumlah,
    status: payment.status,
    createdAt: payment.createdAt || null,
  }))

  return sendSuccess(res, 200, 'Daftar pembayaran admin berhasil diambil', {
    items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
}))

router.get('/users', asyncHandler(async (_req, res) => {
  const users = await User.find().select(userFields).sort({ createdAt: -1, _id: -1 })
  return sendSuccess(res, 200, 'Daftar pengguna admin berhasil diambil', users.map(userResponse))
}))

router.patch(
  '/users/:id/role',
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID pengguna tidak valid')],
    body: [body('role').isIn(['pelanggan', 'admin']).withMessage('role harus pelanggan atau admin')],
  }),
  asyncHandler(async (req, res) => {
    const id = assertObjectId(req.params.id, 'ID pengguna')
    ensureBody(req.body)
    rejectUnknownFields(req.body, ['role'])
    const user = await User.findByIdAndUpdate(id, { $set: { role: req.body.role } }, { new: true, runValidators: true }).select(userFields)
    if (!user) throw new AppError('Pengguna tidak ditemukan', 404)
    return sendSuccess(res, 200, 'Role pengguna berhasil diperbarui', userResponse(user))
  }),
)

export default router
