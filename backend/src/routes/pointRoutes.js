import { Router } from 'express'
import { getMyPoints } from '../controllers/pointController.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'

const router = Router()

router.get('/me', protect, asyncHandler(getMyPoints))

export default router
