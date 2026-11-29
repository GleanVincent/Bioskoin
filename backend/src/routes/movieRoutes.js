import { Router } from 'express'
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

const router = Router()
const adminOnly = [protect, authorize('admin')]

router.get('/', asyncHandler(listMovies))
router.post('/', ...adminOnly, asyncHandler(createMovie))
router.get('/:id', asyncHandler(getMovie))
router.put('/:id', ...adminOnly, asyncHandler(updateMovie))
router.patch('/:id', ...adminOnly, asyncHandler(updateMovie))
router.delete('/:id', ...adminOnly, asyncHandler(deleteMovie))

export default router
