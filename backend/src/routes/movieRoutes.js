import { Router } from 'express'
import { body, param, query } from 'express-validator'
import {
  createMovie,
  deleteMovie,
  getMovie,
  listMovies,
  updateMovie,
} from '../controllers/movieController.js'
import authorize from '../middlewares/authorize.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'
import { validateRequest } from '../middlewares/validateRequest.js'

const router = Router()
const adminOnly = [protect, authorize('admin')]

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
      query('activeOnly').optional().isIn(['true', 'false'])
        .withMessage('activeOnly harus true atau false'),
    ],
  }),
  asyncHandler(listMovies),
)
const movieBody = [
  body('title').optional().isString().withMessage('title harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 150 }).withMessage('title harus 1-150 karakter'),
  body('genre').optional().isArray({ min: 1 }).withMessage('genre harus berupa array berisi minimal satu item'),
  body('genre.*').isString().withMessage('Setiap genre harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 50 }).withMessage('Genre harus 1-50 karakter'),
  body('durationMinutes').optional().isInt({ min: 1, max: 600 })
    .withMessage('durationMinutes harus bilangan bulat antara 1 dan 600'),
  body('rating').optional().isFloat({ min: 0, max: 10 })
    .withMessage('rating harus angka antara 0 dan 10'),
  body('posterUrl').optional().isString().withMessage('posterUrl harus berupa teks').bail()
    .isLength({ max: 250000 }).withMessage('posterUrl maksimal 250000 karakter'),
  body('synopsis').optional().isString().withMessage('synopsis harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 5000 }).withMessage('synopsis harus 1-5000 karakter'),
  body('status').optional().isIn(['tayang', 'nonaktif'])
    .withMessage('status film harus tayang atau nonaktif'),
  body('showUntil').optional({ values: 'null' }).isString().withMessage('showUntil harus berupa teks').bail()
    .custom((value) => {
      if (value === '') return true
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new Error('showUntil harus berformat YYYY-MM-DD')
      }
      return true
    }),
]
router.post(
  '/',
  ...adminOnly,
  validateRequest({ body: movieBody }),
  asyncHandler(createMovie),
)
router.get(
  '/:id',
  validateRequest({ params: [param('id').isMongoId().withMessage('ID film tidak valid')] }),
  asyncHandler(getMovie),
)
router.put(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID film tidak valid')],
    body: movieBody,
  }),
  asyncHandler(updateMovie),
)
router.patch(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID film tidak valid')],
    body: movieBody,
  }),
  asyncHandler(updateMovie),
)
router.delete(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID film tidak valid')],
    query: [
      query('cascade').optional().isIn(['true', 'false'])
        .withMessage('cascade harus true atau false'),
    ],
  }),
  asyncHandler(deleteMovie),
)

export default router
