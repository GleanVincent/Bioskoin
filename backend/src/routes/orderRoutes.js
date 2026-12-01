import { Router } from 'express'
import { body, param, query } from 'express-validator'
import {
  cancelOrder,
  createOrder,
  getOrder,
  getOrderByTicketCode,
  listMyOrders,
  payOrder,
} from '../controllers/orderController.js'
import authorize from '../middlewares/authorize.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'
import { validateRequest } from '../middlewares/validateRequest.js'

const router = Router()

router.post(
  '/',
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
  asyncHandler(createOrder),
)
router.get(
  '/me',
  protect,
  authorize('pelanggan'),
  validateRequest({
    query: [
      query('status').optional().isIn([
        'menunggu_pembayaran',
        'dibayar',
        'dibatalkan',
        'kedaluwarsa',
      ]).withMessage('status pesanan tidak valid'),
    ],
  }),
  asyncHandler(listMyOrders),
)
router.post(
  '/:id/pay',
  protect,
  authorize('pelanggan'),
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID pesanan tidak valid')],
    body: [
      body('metode').isString().withMessage('metode harus berupa teks').bail()
        .trim().isLength({ min: 1, max: 50 }).withMessage('metode harus 1-50 karakter'),
    ],
  }),
  asyncHandler(payOrder),
)
router.patch(
  '/:id/cancel',
  protect,
  authorize('pelanggan'),
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID pesanan tidak valid')],
  }),
  asyncHandler(cancelOrder),
)
router.get(
  '/code/:code',
  protect,
  validateRequest({
    params: [
      param('code').isString().withMessage('Kode tiket harus berupa teks').bail()
        .trim().isLength({ min: 1, max: 64 }).withMessage('Kode tiket tidak valid'),
    ],
  }),
  asyncHandler(getOrderByTicketCode),
)
router.get(
  '/:id',
  protect,
  validateRequest({ params: [param('id').isMongoId().withMessage('ID pesanan tidak valid')] }),
  asyncHandler(getOrder),
)

export default router
