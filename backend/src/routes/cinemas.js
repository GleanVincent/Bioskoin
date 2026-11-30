import { Router } from 'express'
import { body, param, query } from 'express-validator'
import {
  AppError,
  assertObjectId,
  asyncHandler,
  ensureBody,
  escapeRegex,
  rejectUnknownFields,
  requireNumber,
  requireText,
  sendSuccess,
} from '../helpers.js'
import { adminOnly, validateRequest } from '../middleware.js'
import { Cinema, Schedule, Studio } from '../models.js'

// --- Bioskop ---
export const cinemaRouter = Router()
const cinemaFields = ['name', 'city', 'address']

const cinemaResponse = (cinema) => ({
  id: cinema._id.toString(),
  name: cinema.nama,
  city: cinema.kota,
  address: cinema.alamat,
})

const validateCinema = (bodyData, current) => {
  ensureBody(bodyData)
  rejectUnknownFields(bodyData, cinemaFields)
  if (current && Object.keys(bodyData).length === 0) {
    throw new AppError('Isi minimal satu field bioskop yang akan diubah', 400)
  }
  const value = {
    nama: current?.nama || '',
    kota: current?.kota || '',
    alamat: current?.alamat || '',
  }
  if ('name' in bodyData) value.nama = requireText(bodyData.name, 'Nama bioskop', { max: 150 })
  if ('city' in bodyData) value.kota = requireText(bodyData.city, 'Kota', { max: 100 })
  if ('address' in bodyData) value.alamat = requireText(bodyData.address, 'Alamat', { max: 300 })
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

const cinemaBody = [
  body('name').optional().isString().withMessage('name harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 150 }).withMessage('name harus 1-150 karakter'),
  body('city').optional().isString().withMessage('city harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 100 }).withMessage('city harus 1-100 karakter'),
  body('address').optional().isString().withMessage('address harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 300 }).withMessage('address harus 1-300 karakter'),
]
const cinemaIdParam = [param('id').isMongoId().withMessage('ID bioskop tidak valid')]

cinemaRouter.get('/', asyncHandler(async (_req, res) => {
  const cinemas = await Cinema.find().sort({ nama: 1 })
  return sendSuccess(res, 200, 'Daftar bioskop berhasil diambil', cinemas.map(cinemaResponse))
}))

cinemaRouter.get('/:id', validateRequest({ params: cinemaIdParam }), asyncHandler(async (req, res) => {
  const cinema = await Cinema.findById(assertObjectId(req.params.id, 'ID bioskop'))
  if (!cinema) throw new AppError('Bioskop tidak ditemukan', 404)
  return sendSuccess(res, 200, 'Detail bioskop berhasil diambil', cinemaResponse(cinema))
}))

cinemaRouter.post('/', ...adminOnly, validateRequest({ body: cinemaBody }), asyncHandler(async (req, res) => {
  const value = validateCinema(req.body, null)
  await ensureUniqueCinemaName(value.nama)
  const cinema = await Cinema.create(value)
  return sendSuccess(res, 201, 'Bioskop berhasil ditambahkan', cinemaResponse(cinema))
}))

const updateCinema = asyncHandler(async (req, res) => {
  const cinema = await Cinema.findById(assertObjectId(req.params.id, 'ID bioskop'))
  if (!cinema) throw new AppError('Bioskop tidak ditemukan', 404)
  const value = validateCinema(req.body, cinema)
  await ensureUniqueCinemaName(value.nama, cinema._id)
  Object.assign(cinema, value)
  await cinema.save()
  return sendSuccess(res, 200, 'Bioskop berhasil diperbarui', cinemaResponse(cinema))
})

cinemaRouter.put('/:id', ...adminOnly, validateRequest({ params: cinemaIdParam, body: cinemaBody }), updateCinema)
cinemaRouter.patch('/:id', ...adminOnly, validateRequest({ params: cinemaIdParam, body: cinemaBody }), updateCinema)

cinemaRouter.delete('/:id', ...adminOnly, validateRequest({ params: cinemaIdParam }), asyncHandler(async (req, res) => {
  const cinema = await Cinema.findById(assertObjectId(req.params.id, 'ID bioskop'))
  if (!cinema) throw new AppError('Bioskop tidak ditemukan', 404)
  if (await Schedule.exists({ cinema: cinema._id, mulai: { $gte: new Date() } })) {
    throw new AppError('Bioskop masih digunakan oleh jadwal aktif', 409)
  }
  if (await Studio.exists({ cinema: cinema._id })) {
    throw new AppError('Hapus studio di bioskop ini terlebih dahulu', 409)
  }
  await cinema.deleteOne()
  return sendSuccess(res, 200, 'Bioskop berhasil dihapus', { id: cinema._id.toString(), deleted: true })
}))

// --- Studio ---
export const studioRouter = Router()
const studioFields = ['cinemaId', 'name', 'type', 'rows', 'seatsPerRow']
const studioTypes = ['REGULAR', 'PREMIUM', 'IMAX']

const studioResponse = (studio) => ({
  id: studio._id.toString(),
  cinemaId: studio.cinema.toString(),
  name: studio.nama,
  type: studio.tipe,
  rows: studio.jumlahBaris,
  seatsPerRow: studio.jumlahKolom,
})

const validateStudio = (bodyData, current) => {
  ensureBody(bodyData)
  rejectUnknownFields(bodyData, studioFields)
  if (current && Object.keys(bodyData).length === 0) {
    throw new AppError('Isi minimal satu field studio yang akan diubah', 400)
  }
  const value = {
    cinema: current?.cinema,
    nama: current?.nama || '',
    tipe: current?.tipe || 'REGULAR',
    jumlahBaris: current?.jumlahBaris || 0,
    jumlahKolom: current?.jumlahKolom || 0,
  }
  if ('cinemaId' in bodyData) value.cinema = assertObjectId(bodyData.cinemaId, 'ID bioskop')
  if ('name' in bodyData) value.nama = requireText(bodyData.name, 'Nama studio', { max: 100 })
  if ('type' in bodyData) {
    if (!studioTypes.includes(bodyData.type)) {
      throw new AppError(`Tipe studio harus salah satu dari: ${studioTypes.join(', ')}`, 400)
    }
    value.tipe = bodyData.type
  }
  if ('rows' in bodyData) value.jumlahBaris = requireNumber(bodyData.rows, 'Jumlah baris', { min: 1, max: 26, integer: true })
  if ('seatsPerRow' in bodyData) value.jumlahKolom = requireNumber(bodyData.seatsPerRow, 'Kursi per baris', { min: 1, max: 30, integer: true })
  if (!value.cinema || !value.nama || !value.jumlahBaris || !value.jumlahKolom) {
    throw new AppError('Bioskop, nama, jumlah baris, dan kursi per baris wajib diisi', 400)
  }
  return value
}

const ensureUniqueStudioName = async (cinemaId, nama, excludedId) => {
  const duplicate = await Studio.findOne({
    cinema: cinemaId,
    nama: { $regex: `^${escapeRegex(nama)}$`, $options: 'i' },
    ...(excludedId ? { _id: { $ne: excludedId } } : {}),
  })
  if (duplicate) throw new AppError('Nama studio sudah digunakan di bioskop tersebut', 409)
}

const studioBody = [
  body('cinemaId').optional().isMongoId().withMessage('ID bioskop tidak valid'),
  body('name').optional().isString().withMessage('name harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 100 }).withMessage('name harus 1-100 karakter'),
  body('type').optional().isIn(studioTypes).withMessage('type harus REGULAR, PREMIUM, atau IMAX'),
  body('rows').optional().isInt({ min: 1, max: 26 }).withMessage('rows harus bilangan bulat antara 1 dan 26'),
  body('seatsPerRow').optional().isInt({ min: 1, max: 30 }).withMessage('seatsPerRow harus bilangan bulat antara 1 dan 30'),
]
const studioIdParam = [param('id').isMongoId().withMessage('ID studio tidak valid')]

studioRouter.get(
  '/',
  validateRequest({ query: [query('cinemaId').optional().isMongoId().withMessage('ID bioskop tidak valid')] }),
  asyncHandler(async (req, res) => {
    const filter = req.query.cinemaId !== undefined ? { cinema: assertObjectId(req.query.cinemaId, 'ID bioskop') } : {}
    const studios = await Studio.find(filter).sort({ nama: 1 })
    return sendSuccess(res, 200, 'Daftar studio berhasil diambil', studios.map(studioResponse))
  }),
)

studioRouter.get('/:id', validateRequest({ params: studioIdParam }), asyncHandler(async (req, res) => {
  const studio = await Studio.findById(assertObjectId(req.params.id, 'ID studio'))
  if (!studio) throw new AppError('Studio tidak ditemukan', 404)
  return sendSuccess(res, 200, 'Detail studio berhasil diambil', studioResponse(studio))
}))

studioRouter.post('/', ...adminOnly, validateRequest({ body: studioBody }), asyncHandler(async (req, res) => {
  const value = validateStudio(req.body, null)
  if (!(await Cinema.exists({ _id: value.cinema }))) throw new AppError('Bioskop tidak ditemukan', 404)
  await ensureUniqueStudioName(value.cinema, value.nama)
  const studio = await Studio.create(value)
  return sendSuccess(res, 201, 'Studio berhasil ditambahkan', studioResponse(studio))
}))

const updateStudio = asyncHandler(async (req, res) => {
  const studio = await Studio.findById(assertObjectId(req.params.id, 'ID studio'))
  if (!studio) throw new AppError('Studio tidak ditemukan', 404)
  const value = validateStudio(req.body, studio)
  if (!(await Cinema.exists({ _id: value.cinema }))) throw new AppError('Bioskop tidak ditemukan', 404)
  await ensureUniqueStudioName(value.cinema, value.nama, studio._id)

  const hasActiveSchedule = await Schedule.exists({ studio: studio._id, mulai: { $gte: new Date() } })
  if (
    hasActiveSchedule &&
    (!value.cinema.equals(studio.cinema) || value.jumlahBaris !== studio.jumlahBaris || value.jumlahKolom !== studio.jumlahKolom)
  ) {
    throw new AppError('Bioskop dan kapasitas studio tidak dapat diubah saat ada jadwal aktif', 409)
  }

  Object.assign(studio, value)
  await studio.save()
  return sendSuccess(res, 200, 'Studio berhasil diperbarui', studioResponse(studio))
})

studioRouter.put('/:id', ...adminOnly, validateRequest({ params: studioIdParam, body: studioBody }), updateStudio)
studioRouter.patch('/:id', ...adminOnly, validateRequest({ params: studioIdParam, body: studioBody }), updateStudio)

studioRouter.delete('/:id', ...adminOnly, validateRequest({ params: studioIdParam }), asyncHandler(async (req, res) => {
  const studio = await Studio.findById(assertObjectId(req.params.id, 'ID studio'))
  if (!studio) throw new AppError('Studio tidak ditemukan', 404)
  if (await Schedule.exists({ studio: studio._id, mulai: { $gte: new Date() } })) {
    throw new AppError('Studio masih digunakan oleh jadwal aktif', 409)
  }
  await studio.deleteOne()
  return sendSuccess(res, 200, 'Studio berhasil dihapus', { id: studio._id.toString(), deleted: true })
}))
