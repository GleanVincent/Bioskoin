import { Router } from 'express'
import { body, param, query } from 'express-validator'
import {
  getAdminStats,
  listAdminOrders,
  listAdminPayments,
  listAdminUsers,
  updateUserRole,
} from '../controllers/adminController.js'
import authorize from '../middlewares/authorize.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'
import { validateRequest } from '../middlewares/validateRequest.js'

const router = Router()

router.use(protect, authorize('admin'))
router.get('/stats', asyncHandler(getAdminStats))
const orderQuery = [
  query('status').optional().isIn([
    'menunggu_pembayaran',
    'dibayar',
    'dibatalkan',
    'kedaluwarsa',
  ]).withMessage('status pesanan tidak valid'),
  query('tanggal').optional().isISO8601({ strict: true, strictSeparator: true })
    .withMessage('tanggal harus berformat YYYY-MM-DD'),
  query('page').optional().isInt({ min: 1 }).withMessage('page harus bilangan bulat positif'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('limit harus bilangan bulat antara 1 dan 100'),
]
const paymentQuery = [
  query('status').optional().isIn(['berhasil', 'gagal'])
    .withMessage('status pembayaran harus berhasil atau gagal'),
  query('tanggal').optional().isISO8601({ strict: true, strictSeparator: true })
    .withMessage('tanggal harus berformat YYYY-MM-DD'),
  query('page').optional().isInt({ min: 1 }).withMessage('page harus bilangan bulat positif'),
  query('limit').optional().isInt({ min: 1, max: 100 })
    .withMessage('limit harus bilangan bulat antara 1 dan 100'),
]
router.get('/orders', validateRequest({ query: orderQuery }), asyncHandler(listAdminOrders))
router.get('/payments', validateRequest({ query: paymentQuery }), asyncHandler(listAdminPayments))
router.get('/users', asyncHandler(listAdminUsers))
router.patch(
  '/users/:id/role',
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID pengguna tidak valid')],
    body: [
      body('role').isIn(['pelanggan', 'admin'])
        .withMessage('role harus pelanggan atau admin'),
    ],
  }),
  asyncHandler(updateUserRole),
)

export default router
