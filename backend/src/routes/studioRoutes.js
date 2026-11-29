import { Router } from 'express'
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

const router = Router()
const adminOnly = [protect, authorize('admin')]

router.get('/', asyncHandler(listStudios))
router.post('/', ...adminOnly, asyncHandler(createStudio))
router.get('/:id', asyncHandler(getStudio))
router.put('/:id', ...adminOnly, asyncHandler(updateStudio))
router.patch('/:id', ...adminOnly, asyncHandler(updateStudio))
router.delete('/:id', ...adminOnly, asyncHandler(deleteStudio))

export default router
