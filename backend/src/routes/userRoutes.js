import { Router } from 'express'
import {
  updateMe,
  updatePassword,
} from '../controllers/userController.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'

const router = Router()

router.patch('/me', protect, asyncHandler(updateMe))
router.patch('/me/password', protect, asyncHandler(updatePassword))

export default router
