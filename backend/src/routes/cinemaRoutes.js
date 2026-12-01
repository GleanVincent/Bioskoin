import { Router } from 'express'
import { body, param } from 'express-validator'
import {
  createCinema,
  deleteCinema,
  getCinema,
  listCinemas,
  updateCinema,
} from '../controllers/cinemaController.js'
import authorize from '../middlewares/authorize.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'
import { validateRequest } from '../middlewares/validateRequest.js'

const router = Router()
const adminOnly = [protect, authorize('admin')]

router.get('/', asyncHandler(listCinemas))
const cinemaBody = [
  body('name').optional().isString().withMessage('name harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 150 }).withMessage('name harus 1-150 karakter'),
  body('city').optional().isString().withMessage('city harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 100 }).withMessage('city harus 1-100 karakter'),
  body('address').optional().isString().withMessage('address harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 300 }).withMessage('address harus 1-300 karakter'),
]
router.post(
  '/',
  ...adminOnly,
  validateRequest({ body: cinemaBody }),
  asyncHandler(createCinema),
)
router.get(
  '/:id',
  validateRequest({ params: [param('id').isMongoId().withMessage('ID bioskop tidak valid')] }),
  asyncHandler(getCinema),
)
router.put(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID bioskop tidak valid')],
    body: cinemaBody,
  }),
  asyncHandler(updateCinema),
)
router.patch(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID bioskop tidak valid')],
    body: cinemaBody,
  }),
  asyncHandler(updateCinema),
)
router.delete(
  '/:id',
  ...adminOnly,
  validateRequest({ params: [param('id').isMongoId().withMessage('ID bioskop tidak valid')] }),
  asyncHandler(deleteCinema),
)

export default router
