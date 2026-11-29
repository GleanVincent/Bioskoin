import { Router } from 'express'
import {
  cancelOrder,
  createOrder,
  getOrder,
  listMyOrders,
  payOrder,
} from '../controllers/orderController.js'
import authorize from '../middlewares/authorize.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'

const router = Router()

router.post('/', protect, authorize('pelanggan'), asyncHandler(createOrder))
router.get('/me', protect, authorize('pelanggan'), asyncHandler(listMyOrders))
router.post('/:id/pay', protect, authorize('pelanggan'), asyncHandler(payOrder))
router.patch('/:id/cancel', protect, authorize('pelanggan'), asyncHandler(cancelOrder))
router.get('/:id', protect, asyncHandler(getOrder))

export default router
