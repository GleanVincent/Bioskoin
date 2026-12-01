import { Router } from 'express'
import { body } from 'express-validator'
import {
  updateMe,
  updatePassword,
} from '../controllers/userController.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'
import { validateRequest } from '../middlewares/validateRequest.js'

const router = Router()

router.patch(
  '/me',
  protect,
  validateRequest({
    body: [
      body('name').optional().isString().withMessage('Nama harus berupa teks').bail()
        .trim().isLength({ min: 2, max: 100 }).withMessage('Nama harus 2-100 karakter'),
      body('email').optional().isEmail().withMessage('Format email tidak valid'),
    ],
  }),
  asyncHandler(updateMe),
)
router.patch(
  '/me/password',
  protect,
  validateRequest({
    body: [
      body('currentPassword').isString().withMessage('Password lama harus berupa teks').bail()
        .isLength({ min: 1, max: 128 }).withMessage('Password lama tidak valid'),
      body('newPassword').isString().withMessage('Password baru harus berupa teks').bail()
        .isLength({ min: 6, max: 128 }).withMessage('Password baru harus 6-128 karakter'),
    ],
  }),
  asyncHandler(updatePassword),
)

export default router
