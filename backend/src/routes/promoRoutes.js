import { Router } from 'express'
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

const router = Router()
const adminOnly = [protect, authorize('admin')]

router.get('/', optionalProtect, asyncHandler(listPromos))
router.post('/validate', protect, authorize('pelanggan'), asyncHandler(validatePromoCode))
router.post('/', ...adminOnly, asyncHandler(createPromo))
router.get('/:code', optionalProtect, asyncHandler(getPromo))
router.put('/:id', ...adminOnly, asyncHandler(updatePromo))
router.patch('/:id', ...adminOnly, asyncHandler(updatePromo))
router.delete('/:id', ...adminOnly, asyncHandler(deletePromo))

export default router
