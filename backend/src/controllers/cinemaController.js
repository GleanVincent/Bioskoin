import Cinema from '../models/Cinema.js'
import Schedule from '../models/Schedule.js'
import Studio from '../models/Studio.js'
import AppError from '../utils/AppError.js'
import {
  assertObjectId,
  ensureBody,
  escapeRegex,
  rejectUnknownFields,
  requireText,
  sendSuccess,
} from '../utils/resourceUtils.js'

const fields = ['name', 'city', 'address']

const cinemaResponse = (cinema) => ({
  id: cinema._id.toString(),
  name: cinema.nama,
  city: cinema.kota,
  address: cinema.alamat,
})

const validateCinema = (body, current) => {
  ensureBody(body)
  rejectUnknownFields(body, fields)
  if (current && Object.keys(body).length === 0) {
    throw new AppError('Isi minimal satu field bioskop yang akan diubah', 400)
  }
  const value = {
    nama: current?.nama || '',
    kota: current?.kota || '',
    alamat: current?.alamat || '',
  }
  if ('name' in body) value.nama = requireText(body.name, 'Nama bioskop', { max: 150 })
  if ('city' in body) value.kota = requireText(body.city, 'Kota', { max: 100 })
  if ('address' in body) value.alamat = requireText(body.address, 'Alamat', { max: 300 })
  if (!value.nama || !value.kota || !value.alamat) {
    throw new AppError('Nama, kota, dan alamat bioskop wajib diisi', 400)
  }
  return value
}

const ensureUniqueCinemaName = async (nama, excludedId) => {
  const duplicate = await Cinema.findOne({
    nama: { $regex: `^${escapeRegex(nama)}$`, $options: 'i' },
    ...(excludedId ? { _id: { $ne: excludedId } } : {}),
  })
  if (duplicate) throw new AppError('Nama bioskop sudah digunakan', 409)
}

export const listCinemas = async (req, res) => {
  const cinemas = await Cinema.find().sort({ nama: 1 })
  return sendSuccess(res, 200, 'Daftar bioskop berhasil diambil', cinemas.map(cinemaResponse))
}

export const getCinema = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID bioskop')
  const cinema = await Cinema.findById(id)
  if (!cinema) throw new AppError('Bioskop tidak ditemukan', 404)
  return sendSuccess(res, 200, 'Detail bioskop berhasil diambil', cinemaResponse(cinema))
}

export const createCinema = async (req, res) => {
  const value = validateCinema(req.body, null)
  await ensureUniqueCinemaName(value.nama)
  const cinema = await Cinema.create(value)
  return sendSuccess(res, 201, 'Bioskop berhasil ditambahkan', cinemaResponse(cinema))
}

export const updateCinema = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID bioskop')
  const cinema = await Cinema.findById(id)
  if (!cinema) throw new AppError('Bioskop tidak ditemukan', 404)
  const value = validateCinema(req.body, cinema)
  await ensureUniqueCinemaName(value.nama, cinema._id)
  Object.assign(cinema, value)
  await cinema.save()
  return sendSuccess(res, 200, 'Bioskop berhasil diperbarui', cinemaResponse(cinema))
}

export const deleteCinema = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID bioskop')
  const cinema = await Cinema.findById(id)
  if (!cinema) throw new AppError('Bioskop tidak ditemukan', 404)

  if (await Schedule.exists({ cinema: cinema._id, mulai: { $gte: new Date() } })) {
    throw new AppError('Bioskop masih digunakan oleh jadwal aktif', 409)
  }
  if (await Studio.exists({ cinema: cinema._id })) {
    throw new AppError('Hapus studio di bioskop ini terlebih dahulu', 409)
  }

  await cinema.deleteOne()
  return sendSuccess(res, 200, 'Bioskop berhasil dihapus', {
    id: cinema._id.toString(),
    deleted: true,
  })
}
