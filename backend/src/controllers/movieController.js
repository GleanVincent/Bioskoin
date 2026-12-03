import Movie from '../models/Movie.js'
import Order from '../models/Order.js'
import Schedule from '../models/Schedule.js'
import Seat from '../models/Seat.js'
import AppError from '../utils/AppError.js'
import { isMovieShowingOnDate, localDateKey } from '../utils/bookingRules.js'
import {
  assertObjectId,
  ensureBody,
  escapeRegex,
  rejectUnknownFields,
  requireNumber,
  requireText,
  sendSuccess,
} from '../utils/resourceUtils.js'

const fields = [
  'title',
  'genre',
  'durationMinutes',
  'rating',
  'posterUrl',
  'synopsis',
  'status',
  'showUntil',
]

const movieResponse = (movie) => ({
  id: movie._id.toString(),
  title: movie.judul,
  genre: movie.genre,
  durationMinutes: movie.durasiMenit,
  rating: movie.rating,
  posterUrl: movie.posterUrl || '',
  synopsis: movie.sinopsis,
  status: movie.status,
  showUntil: movie.tayangSampai || '',
})

const parseShowUntil = (raw) => {
  if (raw === null || raw === '') return null
  if (typeof raw !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    throw new AppError('Tanggal tayang sampai harus berformat YYYY-MM-DD', 400)
  }
  const [year, month, day] = raw.split('-').map(Number)
  const parsed = new Date(year, month - 1, day)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    throw new AppError('Tanggal tayang sampai tidak valid', 400)
  }
  return raw
}

const validateMovie = (body, current) => {
  ensureBody(body)
  rejectUnknownFields(body, fields)
  if (current && Object.keys(body).length === 0) {
    throw new AppError('Isi minimal satu field film yang akan diubah', 400)
  }

  const value = {
    judul: current?.judul || '',
    genre: current?.genre || [],
    durasiMenit: current?.durasiMenit || 0,
    rating: current?.rating,
    posterUrl: current?.posterUrl || '',
    sinopsis: current?.sinopsis || '',
    status: current?.status || 'tayang',
    tayangSampai: current?.tayangSampai ?? null,
  }

  if ('title' in body) value.judul = requireText(body.title, 'Judul film', { max: 150 })
  if ('genre' in body) {
    if (!Array.isArray(body.genre) || body.genre.length === 0) {
      throw new AppError('Genre harus berupa array yang berisi minimal satu genre', 400)
    }
    value.genre = body.genre.map((genre) => requireText(genre, 'Genre', { max: 50 }))
  }
  if ('durationMinutes' in body) {
    value.durasiMenit = requireNumber(body.durationMinutes, 'Durasi film', {
      min: 1,
      max: 600,
      integer: true,
    })
  }
  if ('rating' in body) {
    value.rating = requireNumber(body.rating, 'Rating', { min: 0, max: 10 })
  }
  if ('posterUrl' in body) {
    value.posterUrl = body.posterUrl === '' ? '' : requireText(body.posterUrl, 'URL poster', { max: 250000 })
  }
  if ('synopsis' in body) {
    value.sinopsis = requireText(body.synopsis, 'Sinopsis', { max: 5000 })
  }
  if ('status' in body) {
    if (!['tayang', 'nonaktif'].includes(body.status)) {
      throw new AppError('Status film harus tayang atau nonaktif', 400)
    }
    value.status = body.status
  }
  if ('showUntil' in body) {
    value.tayangSampai = parseShowUntil(body.showUntil)
  }
  if (!value.judul || !value.sinopsis || value.genre.length === 0 || !value.durasiMenit) {
    throw new AppError('Judul, sinopsis, genre, dan durasi wajib diisi', 400)
  }

  return value
}

const ensureUniqueTitle = async (judul, excludedId) => {
  const duplicate = await Movie.findOne({
    judul: { $regex: `^${escapeRegex(judul)}$`, $options: 'i' },
    ...(excludedId ? { _id: { $ne: excludedId } } : {}),
  })
  if (duplicate) throw new AppError('Judul film sudah digunakan', 409)
}

export const listMovies = async (req, res) => {
  const page = req.query.page === undefined ? 1 : Number(req.query.page)
  const limit = req.query.limit === undefined ? 10 : Number(req.query.limit)
  if (!Number.isInteger(page) || page < 1) throw new AppError('page harus bilangan bulat positif', 400)
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError('limit harus bilangan bulat antara 1 dan 100', 400)
  }

  const filter = {}
  if (req.query.q !== undefined) {
    const query = requireText(req.query.q, 'q', { max: 100 })
    filter.judul = { $regex: escapeRegex(query), $options: 'i' }
  }
  if (req.query.genre !== undefined) {
    const genre = requireText(req.query.genre, 'genre', { max: 50 })
    filter.genre = { $regex: `^${escapeRegex(genre)}$`, $options: 'i' }
  }
  if (req.query.activeOnly === 'true') {
    const todayKey = localDateKey(new Date())
    filter.status = 'tayang'
    filter.$or = [
      { tayangSampai: null },
      { tayangSampai: { $exists: false } },
      { tayangSampai: { $gte: todayKey } },
    ]
  }

  const [movies, total] = await Promise.all([
    Movie.find(filter).sort({ judul: 1 }).skip((page - 1) * limit).limit(limit),
    Movie.countDocuments(filter),
  ])
  return sendSuccess(res, 200, 'Daftar film berhasil diambil', {
    items: movies.map(movieResponse),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
}

export const getMovie = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID film')
  const movie = await Movie.findById(id)
  if (!movie) throw new AppError('Film tidak ditemukan', 404)
  return sendSuccess(res, 200, 'Detail film berhasil diambil', movieResponse(movie))
}

export const createMovie = async (req, res) => {
  const value = validateMovie(req.body, null)
  await ensureUniqueTitle(value.judul)
  const movie = await Movie.create(value)
  return sendSuccess(res, 201, 'Film berhasil ditambahkan', movieResponse(movie))
}

export const updateMovie = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID film')
  const movie = await Movie.findById(id)
  if (!movie) throw new AppError('Film tidak ditemukan', 404)
  const value = validateMovie(req.body, movie)
  await ensureUniqueTitle(value.judul, movie._id)

  if (
    value.durasiMenit !== movie.durasiMenit &&
    await Schedule.exists({ movie: movie._id, mulai: { $gte: new Date() } })
  ) {
    throw new AppError('Durasi film tidak dapat diubah karena masih memiliki jadwal aktif', 409)
  }

  let expiredScheduleIds = []
  if (value.tayangSampai && value.tayangSampai !== movie.tayangSampai) {
    const [year, month, day] = value.tayangSampai.split('-').map(Number)
    const cutoff = new Date(year, month - 1, day + 1)
    const schedulesAfterLimit = await Schedule.find({
      movie: movie._id,
      mulai: { $gte: cutoff },
    }).select('_id').lean()
    expiredScheduleIds = schedulesAfterLimit.map((item) => item._id)
    if (expiredScheduleIds.length > 0) {
      if (
        await Order.exists({ schedule: { $in: expiredScheduleIds } }) ||
        await Seat.exists({ schedule: { $in: expiredScheduleIds }, status: 'dipesan' })
      ) {
        throw new AppError(
          'Batas tayang tidak dapat dimajukan karena ada jadwal setelah tanggal tersebut yang sudah memiliki pesanan',
          409,
        )
      }
    }
  }

  Object.assign(movie, value)
  await movie.save()
  if (expiredScheduleIds.length > 0) {
    await Seat.deleteMany({ schedule: { $in: expiredScheduleIds } })
    await Schedule.deleteMany({ _id: { $in: expiredScheduleIds } })
  }
  return sendSuccess(res, 200, 'Film berhasil diperbarui', movieResponse(movie))
}

export const deleteMovie = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID film')
  const movie = await Movie.findById(id)
  if (!movie) throw new AppError('Film tidak ditemukan', 404)

  const cascade = req.query.cascade === 'true'
  if (!cascade) {
    if (await Schedule.exists({ movie: movie._id, mulai: { $gte: new Date() } })) {
      throw new AppError('Film masih digunakan oleh jadwal aktif', 409)
    }
    await movie.deleteOne()
    return sendSuccess(res, 200, 'Film berhasil dihapus', { id: movie._id.toString(), deleted: true })
  }

  const previousStatus = movie.status
  await Movie.updateOne({ _id: movie._id }, { $set: { status: 'nonaktif' } })

  const schedules = await Schedule.find({ movie: movie._id }).select('_id').lean()
  const scheduleIds = schedules.map((schedule) => schedule._id)
  if (scheduleIds.length > 0) {
    if (
      await Order.exists({ schedule: { $in: scheduleIds } }) ||
      await Seat.exists({ schedule: { $in: scheduleIds }, status: 'dipesan' })
    ) {
      await Movie.updateOne({ _id: movie._id }, { $set: { status: previousStatus } })
      throw new AppError(
        'Film sudah memiliki pesanan atau kursi dipesan. Ubah status film menjadi Nonaktif agar tidak tayang lagi.',
        409,
      )
    }
    await Seat.deleteMany({ schedule: { $in: scheduleIds } })
    await Schedule.deleteMany({ _id: { $in: scheduleIds } })
  }

  await movie.deleteOne()
  return sendSuccess(res, 200, 'Film dan jadwal terkait berhasil dihapus', {
    id: movie._id.toString(),
    deleted: true,
    deletedSchedules: scheduleIds.length,
  })
}
