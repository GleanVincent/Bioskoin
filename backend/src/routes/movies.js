import { Router } from 'express'
import { body, param, query } from 'express-validator'
import {
  AppError,
  assertObjectId,
  asyncHandler,
  ensureBody,
  escapeRegex,
  parsePagination,
  rejectUnknownFields,
  requireNumber,
  requireText,
  sendSuccess,
} from '../helpers.js'
import { adminOnly, validateRequest } from '../middleware.js'
import { Movie, Schedule } from '../models.js'

const router = Router()
const fields = ['title', 'genre', 'durationMinutes', 'rating', 'posterUrl', 'synopsis', 'status']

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

const validateMovie = (bodyData, current) => {
  ensureBody(bodyData)
  rejectUnknownFields(bodyData, fields)
  if (current && Object.keys(bodyData).length === 0) {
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

  if ('title' in bodyData) value.judul = requireText(bodyData.title, 'Judul film', { max: 150 })
  if ('genre' in bodyData) {
    if (!Array.isArray(bodyData.genre) || bodyData.genre.length === 0) {
      throw new AppError('Genre harus berupa array yang berisi minimal satu genre', 400)
    }
    value.genre = bodyData.genre.map((item) => requireText(item, 'Genre', { max: 50 }))
  }
  if ('durationMinutes' in bodyData) {
    value.durasiMenit = requireNumber(bodyData.durationMinutes, 'Durasi film', { min: 1, max: 600, integer: true })
  }
  if ('rating' in bodyData) value.rating = requireNumber(bodyData.rating, 'Rating', { min: 0, max: 10 })
  if ('posterUrl' in bodyData) {
    value.posterUrl = bodyData.posterUrl === '' ? '' : requireText(bodyData.posterUrl, 'URL poster', { max: 2048 })
  }
  if ('synopsis' in bodyData) value.sinopsis = requireText(bodyData.synopsis, 'Sinopsis', { max: 5000 })
  if ('status' in bodyData) {
    if (!['tayang', 'nonaktif'].includes(bodyData.status)) {
      throw new AppError('Status film harus tayang atau nonaktif', 400)
    }
    value.status = bodyData.status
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

const movieBody = [
  body('title').optional().isString().withMessage('title harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 150 }).withMessage('title harus 1-150 karakter'),
  body('genre').optional().isArray({ min: 1 }).withMessage('genre harus berupa array berisi minimal satu item'),
  body('genre.*').isString().withMessage('Setiap genre harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 50 }).withMessage('Genre harus 1-50 karakter'),
  body('durationMinutes').optional().isInt({ min: 1, max: 600 })
    .withMessage('durationMinutes harus bilangan bulat antara 1 dan 600'),
  body('rating').optional().isFloat({ min: 0, max: 10 }).withMessage('rating harus angka antara 0 dan 10'),
  body('posterUrl').optional().isString().withMessage('posterUrl harus berupa teks').bail()
    .isLength({ max: 2048 }).withMessage('posterUrl maksimal 2048 karakter'),
  body('synopsis').optional().isString().withMessage('synopsis harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 5000 }).withMessage('synopsis harus 1-5000 karakter'),
  body('status').optional().isIn(['tayang', 'nonaktif']).withMessage('status film harus tayang atau nonaktif'),
]

const idParam = [param('id').isMongoId().withMessage('ID film tidak valid')]

router.get(
  '/',
  validateRequest({
    query: [
      query('q').optional().isString().withMessage('q harus berupa teks').bail()
        .isLength({ max: 100 }).withMessage('q maksimal 100 karakter'),
      query('genre').optional().isString().withMessage('genre harus berupa teks').bail()
        .isLength({ max: 50 }).withMessage('genre maksimal 50 karakter'),
      query('page').optional().isInt({ min: 1 }).withMessage('page harus bilangan bulat positif'),
      query('limit').optional().isInt({ min: 1, max: 100 })
        .withMessage('limit harus bilangan bulat antara 1 dan 100'),
    ],
  }),
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query)
    const filter = {}
    if (req.query.q !== undefined) {
      filter.judul = { $regex: escapeRegex(requireText(req.query.q, 'q', { max: 100 })), $options: 'i' }
    }
    if (req.query.genre !== undefined) {
      filter.genre = { $regex: `^${escapeRegex(requireText(req.query.genre, 'genre', { max: 50 }))}$`, $options: 'i' }
    }
    const [movies, total] = await Promise.all([
      Movie.find(filter).sort({ judul: 1 }).skip(skip).limit(limit),
      Movie.countDocuments(filter),
    ])
    return sendSuccess(res, 200, 'Daftar film berhasil diambil', {
      items: movies.map(movieResponse),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    })
  }),
)

router.get('/:id', validateRequest({ params: idParam }), asyncHandler(async (req, res) => {
  const movie = await Movie.findById(assertObjectId(req.params.id, 'ID film'))
  if (!movie) throw new AppError('Film tidak ditemukan', 404)
  return sendSuccess(res, 200, 'Detail film berhasil diambil', movieResponse(movie))
}))

router.post('/', ...adminOnly, validateRequest({ body: movieBody }), asyncHandler(async (req, res) => {
  const value = validateMovie(req.body, null)
  await ensureUniqueTitle(value.judul)
  const movie = await Movie.create(value)
  return sendSuccess(res, 201, 'Film berhasil ditambahkan', movieResponse(movie))
}))

const updateMovie = asyncHandler(async (req, res) => {
  const movie = await Movie.findById(assertObjectId(req.params.id, 'ID film'))
  if (!movie) throw new AppError('Film tidak ditemukan', 404)
  const value = validateMovie(req.body, movie)
  await ensureUniqueTitle(value.judul, movie._id)
  if (value.durasiMenit !== movie.durasiMenit && await Schedule.exists({ movie: movie._id, mulai: { $gte: new Date() } })) {
    throw new AppError('Durasi film tidak dapat diubah karena masih memiliki jadwal aktif', 409)
  }
  Object.assign(movie, value)
  await movie.save()
  return sendSuccess(res, 200, 'Film berhasil diperbarui', movieResponse(movie))
})

router.put('/:id', ...adminOnly, validateRequest({ params: idParam, body: movieBody }), updateMovie)
router.patch('/:id', ...adminOnly, validateRequest({ params: idParam, body: movieBody }), updateMovie)

router.delete('/:id', ...adminOnly, validateRequest({ params: idParam }), asyncHandler(async (req, res) => {
  const movie = await Movie.findById(assertObjectId(req.params.id, 'ID film'))
  if (!movie) throw new AppError('Film tidak ditemukan', 404)
  if (await Schedule.exists({ movie: movie._id, mulai: { $gte: new Date() } })) {
    throw new AppError('Film masih digunakan oleh jadwal aktif', 409)
  }
  await movie.deleteOne()
  return sendSuccess(res, 200, 'Film berhasil dihapus', { id: movie._id.toString(), deleted: true })
}))

export default router
