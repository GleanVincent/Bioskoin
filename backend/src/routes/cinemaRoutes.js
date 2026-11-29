import { Router } from 'express'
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

const router = Router()
const adminOnly = [protect, authorize('admin')]

router.get('/', asyncHandler(listCinemas))
router.post('/', ...adminOnly, asyncHandler(createCinema))
router.get('/:id', asyncHandler(getCinema))
router.put('/:id', ...adminOnly, asyncHandler(updateCinema))
router.patch('/:id', ...adminOnly, asyncHandler(updateCinema))
router.delete('/:id', ...adminOnly, asyncHandler(deleteCinema))

export default router
