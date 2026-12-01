import Point from '../models/Point.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { sendSuccess } from '../utils/resourceUtils.js'

export const getMyPoints = async (req, res) => {
  const [user, history] = await Promise.all([
    User.findById(req.user._id).select('poin'),
    Point.find({ user: req.user._id })
      .populate({ path: 'order', select: 'kodeTiket' })
      .sort({ createdAt: -1 }),
  ])
  if (!user) throw new AppError('Pengguna tidak ditemukan', 404)

  return sendSuccess(res, 200, 'Saldo dan riwayat poin berhasil diambil', {
    saldo: user.poin,
    riwayat: history.map((entry) => ({
      id: entry._id.toString(),
      tipe: entry.tipe,
      jumlah: entry.jumlah,
      keterangan: entry.keterangan,
      orderId: entry.order?._id?.toString() || entry.order?.toString() || null,
      kodeTiket: entry.order?.kodeTiket || null,
      createdAt: entry.createdAt,
    })),
  })
}
