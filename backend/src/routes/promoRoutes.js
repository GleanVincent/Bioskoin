import { Router } from 'express'
import { body, param } from 'express-validator'
import {
  createPromo,
  deletePromo,
  getPromo,
  listPromos,
  updatePromo,
  validatePromoCode,
} from '../controllers/promoController.js'
import authorize from '../middlewares/authorize.js'
import optionalProtect from '../middlewares/optionalProtect.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'
import { validateRequest } from '../middlewares/validateRequest.js'

const router = Router()
const adminOnly = [protect, authorize('admin')]

router.get('/', optionalProtect, asyncHandler(listPromos))
router.post(
  '/validate',
  protect,
  authorize('pelanggan'),
  validateRequest({
    body: [
      body('scheduleId').isMongoId().withMessage('ID jadwal tidak valid'),
      body('kursi').isArray({ min: 1, max: 6 }).withMessage('kursi harus berisi 1-6 item'),
      body('kursi.*').isString().withMessage('Kode kursi harus berupa teks'),
      body('kodePromo').optional({ values: 'null' }).isString()
        .withMessage('kodePromo harus berupa teks'),
      body('gunakanPoin').optional().isInt({ min: 0 })
        .withMessage('gunakanPoin harus bilangan bulat positif atau nol'),
    ],
  }),
  asyncHandler(validatePromoCode),
)
const promoBody = [
  body('code').optional().isString().withMessage('code harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 40 }).withMessage('code harus 1-40 karakter'),
  body('name').optional().isString().withMessage('name harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 150 }).withMessage('name harus 1-150 karakter'),
  body('type').optional().isIn([
    'discount',
    'discount-amount',
    'bundling',
    'buy-one-get-one',
    'buy-two-get-one',
  ]).withMessage('type promo tidak valid'),
  body('value').optional().isFloat({ min: 0, max: 100000000 })
    .withMessage('value harus angka antara 0 dan 100000000'),
  body('minSeats').optional().isInt({ min: 1, max: 6 })
    .withMessage('minSeats harus bilangan bulat antara 1 dan 6'),
  body('validFrom').optional().isISO8601()
    .withMessage('validFrom harus berupa tanggal ISO'),
  body('validUntil').optional().isISO8601()
    .withMessage('validUntil harus berupa tanggal ISO'),
  body('description').optional().isString().withMessage('description harus berupa teks').bail()
    .isLength({ max: 1000 }).withMessage('description maksimal 1000 karakter'),
  body('active').optional().isBoolean({ strict: true })
    .withMessage('active harus berupa boolean'),
]
router.post(
  '/',
  ...adminOnly,
  validateRequest({ body: promoBody }),
  asyncHandler(createPromo),
)
router.get(
  '/:code',
  optionalProtect,
  validateRequest({
    params: [param('code').isString().withMessage('Kode promo harus berupa teks').bail()
      .isLength({ min: 1, max: 40 }).withMessage('Kode promo harus 1-40 karakter')],
  }),
  asyncHandler(getPromo),
)
router.put(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID promo tidak valid')],
    body: promoBody,
  }),
  asyncHandler(updatePromo),
)
router.patch(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID promo tidak valid')],
    body: promoBody,
  }),
  asyncHandler(updatePromo),
)
router.delete(
  '/:id',
  ...adminOnly,
  validateRequest({ params: [param('id').isMongoId().withMessage('ID promo tidak valid')] }),
  asyncHandler(deletePromo),
)

export default router
