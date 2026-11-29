import { Router } from 'express'
import { getMe, login, register } from '../controllers/authController.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'

const router = Router()

router.post('/register', asyncHandler(register))
router.post('/login', asyncHandler(login))
router.get('/me', protect, asyncHandler(getMe))

export default router
