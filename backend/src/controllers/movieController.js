import Movie from '../models/Movie.js'
import Schedule from '../models/Schedule.js'
import AppError from '../utils/AppError.js'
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
})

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

  Object.assign(movie, value)
  await movie.save()
  return sendSuccess(res, 200, 'Film berhasil diperbarui', movieResponse(movie))
}

export const deleteMovie = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID film')
  const movie = await Movie.findById(id)
  if (!movie) throw new AppError('Film tidak ditemukan', 404)
  if (await Schedule.exists({ movie: movie._id, mulai: { $gte: new Date() } })) {
    throw new AppError('Film masih digunakan oleh jadwal aktif', 409)
  }
  await movie.deleteOne()
  return sendSuccess(res, 200, 'Film berhasil dihapus', { id: movie._id.toString(), deleted: true })
}
