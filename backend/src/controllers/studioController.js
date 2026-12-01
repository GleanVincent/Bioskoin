import Cinema from '../models/Cinema.js'
import Schedule from '../models/Schedule.js'
import Studio from '../models/Studio.js'
import AppError from '../utils/AppError.js'
import {
  assertObjectId,
  ensureBody,
  rejectUnknownFields,
  requireNumber,
  requireText,
  sendSuccess,
} from '../utils/resourceUtils.js'

const fields = ['cinemaId', 'name', 'type', 'rows', 'seatsPerRow']
const studioTypes = ['REGULAR', 'PREMIUM', 'IMAX']

const studioResponse = (studio) => ({
  id: studio._id.toString(),
  cinemaId: studio.cinema.toString(),
  name: studio.nama,
  type: studio.tipe,
  rows: studio.jumlahBaris,
  seatsPerRow: studio.jumlahKolom,
})

const validateStudio = (body, current) => {
  ensureBody(body)
  rejectUnknownFields(body, fields)
  if (current && Object.keys(body).length === 0) {
    throw new AppError('Isi minimal satu field studio yang akan diubah', 400)
  }

  const value = {
    cinema: current?.cinema,
    nama: current?.nama || '',
    tipe: current?.tipe || 'REGULAR',
    jumlahBaris: current?.jumlahBaris || 0,
    jumlahKolom: current?.jumlahKolom || 0,
  }
  if ('cinemaId' in body) value.cinema = assertObjectId(body.cinemaId, 'ID bioskop')
  if ('name' in body) value.nama = requireText(body.name, 'Nama studio', { max: 100 })
  if ('type' in body) {
    if (!studioTypes.includes(body.type)) {
      throw new AppError(`Tipe studio harus salah satu dari: ${studioTypes.join(', ')}`, 400)
    }
    value.tipe = body.type
  }
  if ('rows' in body) {
    value.jumlahBaris = requireNumber(body.rows, 'Jumlah baris', { min: 1, max: 26, integer: true })
  }
  if ('seatsPerRow' in body) {
    value.jumlahKolom = requireNumber(body.seatsPerRow, 'Kursi per baris', { min: 1, max: 30, integer: true })
  }
  if (!value.cinema || !value.nama || !value.jumlahBaris || !value.jumlahKolom) {
    throw new AppError('Bioskop, nama, jumlah baris, dan kursi per baris wajib diisi', 400)
  }
  return value
}

const ensureCinemaExists = async (cinemaId) => {
  if (!(await Cinema.exists({ _id: cinemaId }))) {
    throw new AppError('Bioskop tidak ditemukan', 404)
  }
}

const ensureUniqueName = async (cinemaId, nama, excludedId) => {
  const duplicate = await Studio.findOne({
    cinema: cinemaId,
    nama: { $regex: `^${nama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    ...(excludedId ? { _id: { $ne: excludedId } } : {}),
  })
  if (duplicate) throw new AppError('Nama studio sudah digunakan di bioskop tersebut', 409)
}

export const listStudios = async (req, res) => {
  const filter = {}
  if (req.query.cinemaId !== undefined) {
    filter.cinema = assertObjectId(req.query.cinemaId, 'ID bioskop')
  }
  const studios = await Studio.find(filter).sort({ nama: 1 })
  return sendSuccess(res, 200, 'Daftar studio berhasil diambil', studios.map(studioResponse))
}

export const getStudio = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID studio')
  const studio = await Studio.findById(id)
  if (!studio) throw new AppError('Studio tidak ditemukan', 404)
  return sendSuccess(res, 200, 'Detail studio berhasil diambil', studioResponse(studio))
}

export const createStudio = async (req, res) => {
  const value = validateStudio(req.body, null)
  await ensureCinemaExists(value.cinema)
  await ensureUniqueName(value.cinema, value.nama)
  const studio = await Studio.create(value)
  return sendSuccess(res, 201, 'Studio berhasil ditambahkan', studioResponse(studio))
}

export const updateStudio = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID studio')
  const studio = await Studio.findById(id)
  if (!studio) throw new AppError('Studio tidak ditemukan', 404)
  const value = validateStudio(req.body, studio)
  await ensureCinemaExists(value.cinema)
  await ensureUniqueName(value.cinema, value.nama, studio._id)

  const hasActiveSchedule = await Schedule.exists({
    studio: studio._id,
    mulai: { $gte: new Date() },
  })
  if (
    hasActiveSchedule &&
    (value.cinema.toString() !== studio.cinema.toString() ||
      value.jumlahBaris !== studio.jumlahBaris ||
      value.jumlahKolom !== studio.jumlahKolom)
  ) {
    throw new AppError('Bioskop dan kapasitas studio tidak dapat diubah saat ada jadwal aktif', 409)
  }

  Object.assign(studio, value)
  await studio.save()
  return sendSuccess(res, 200, 'Studio berhasil diperbarui', studioResponse(studio))
}

export const deleteStudio = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID studio')
  const studio = await Studio.findById(id)
  if (!studio) throw new AppError('Studio tidak ditemukan', 404)
  if (await Schedule.exists({ studio: studio._id, mulai: { $gte: new Date() } })) {
    throw new AppError('Studio masih digunakan oleh jadwal aktif', 409)
  }
  await studio.deleteOne()
  return sendSuccess(res, 200, 'Studio berhasil dihapus', {
    id: studio._id.toString(),
    deleted: true,
  })
}
