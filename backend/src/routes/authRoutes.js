import { Router } from 'express'
import { body } from 'express-validator'
import { getMe, login, register } from '../controllers/authController.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'
import { validateRequest } from '../middlewares/validateRequest.js'

const router = Router()

router.post(
  '/register',
  validateRequest({
    body: [
      body('name').isString().withMessage('Nama harus berupa teks').bail()
        .trim().isLength({ min: 2, max: 100 }).withMessage('Nama harus 2-100 karakter'),
      body('email').isEmail().withMessage('Format email tidak valid'),
      body('password').isString().withMessage('Password harus berupa teks').bail()
        .isLength({ min: 6, max: 128 }).withMessage('Password harus 6-128 karakter'),
    ],
  }),
  asyncHandler(register),
)
router.post(
  '/login',
  validateRequest({
    body: [
      body('email').isEmail().withMessage('Format email tidak valid'),
      body('password').isString().withMessage('Password harus berupa teks').bail()
        .isLength({ min: 1, max: 128 }).withMessage('Password harus 1-128 karakter'),
    ],
  }),
  asyncHandler(login),
)
router.get('/me', protect, asyncHandler(getMe))

export default router
