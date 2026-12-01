import { Router } from 'express'
import { body, param, query } from 'express-validator'
import {
  createStudio,
  deleteStudio,
  getStudio,
  listStudios,
  updateStudio,
} from '../controllers/studioController.js'
import authorize from '../middlewares/authorize.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'
import { validateRequest } from '../middlewares/validateRequest.js'

const router = Router()
const adminOnly = [protect, authorize('admin')]

router.get(
  '/',
  validateRequest({
    query: [query('cinemaId').optional().isMongoId().withMessage('ID bioskop tidak valid')],
  }),
  asyncHandler(listStudios),
)
const studioBody = [
  body('cinemaId').optional().isMongoId().withMessage('ID bioskop tidak valid'),
  body('name').optional().isString().withMessage('name harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 100 }).withMessage('name harus 1-100 karakter'),
  body('type').optional().isIn(['REGULAR', 'PREMIUM', 'IMAX'])
    .withMessage('type harus REGULAR, PREMIUM, atau IMAX'),
  body('rows').optional().isInt({ min: 1, max: 26 })
    .withMessage('rows harus bilangan bulat antara 1 dan 26'),
  body('seatsPerRow').optional().isInt({ min: 1, max: 30 })
    .withMessage('seatsPerRow harus bilangan bulat antara 1 dan 30'),
]
router.post(
  '/',
  ...adminOnly,
  validateRequest({ body: studioBody }),
  asyncHandler(createStudio),
)
router.get(
  '/:id',
  validateRequest({ params: [param('id').isMongoId().withMessage('ID studio tidak valid')] }),
  asyncHandler(getStudio),
)
router.put(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID studio tidak valid')],
    body: studioBody,
  }),
  asyncHandler(updateStudio),
)
router.patch(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID studio tidak valid')],
    body: studioBody,
  }),
  asyncHandler(updateStudio),
)
router.delete(
  '/:id',
  ...adminOnly,
  validateRequest({ params: [param('id').isMongoId().withMessage('ID studio tidak valid')] }),
  asyncHandler(deleteStudio),
)

export default router
