import bcrypt from 'bcryptjs'
import { Router } from 'express'
import { body } from 'express-validator'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { AppError, asyncHandler, publicUser, sendSuccess } from '../helpers.js'
import { protect, validateRequest } from '../middleware.js'
import { User } from '../models.js'

const isValidEmail = (email) =>
  typeof email === 'string' && /^\S+@\S+\.\S+$/.test(email.trim())

const createToken = (userId) =>
  jwt.sign({ id: userId.toString() }, config.jwtSecret, { expiresIn: config.jwtExpiresIn })

export const authRouter = Router()
export const userRouter = Router()

authRouter.post(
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
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body
    const normalizedEmail = email.trim().toLowerCase()
    if (await User.exists({ email: normalizedEmail })) {
      throw new AppError('Email sudah terdaftar', 409)
    }

    const user = await User.create({
      nama: name.trim(),
      email: normalizedEmail,
      password,
      role: 'pelanggan',
      poin: 0,
    })
    return sendSuccess(res, 201, 'Registrasi berhasil', {
      token: createToken(user._id),
      user: publicUser(user),
    })
  }),
)

authRouter.post(
  '/login',
  validateRequest({
    body: [
      body('email').isEmail().withMessage('Format email tidak valid'),
      body('password').isString().withMessage('Password harus berupa teks').bail()
        .isLength({ min: 1, max: 128 }).withMessage('Password harus 1-128 karakter'),
    ],
  }),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password')
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new AppError('Email atau password salah', 401)
    }
    return sendSuccess(res, 200, 'Login berhasil', {
      token: createToken(user._id),
      user: publicUser(user),
    })
  }),
)

authRouter.get('/me', protect, asyncHandler(async (req, res) =>
  sendSuccess(res, 200, 'Data pengguna berhasil diambil', publicUser(req.user)),
))

userRouter.patch(
  '/me',
  protect,
  validateRequest({
    body: [
      body('name').optional().isString().withMessage('Nama harus berupa teks').bail()
        .trim().isLength({ min: 2, max: 100 }).withMessage('Nama harus 2-100 karakter'),
      body('email').optional().isEmail().withMessage('Format email tidak valid'),
    ],
  }),
  asyncHandler(async (req, res) => {
    const { name, email } = req.body
    if (name === undefined && email === undefined) {
      throw new AppError('Isi nama atau email yang ingin diubah', 400)
    }
    if (email !== undefined && !isValidEmail(email)) {
      throw new AppError('Format email tidak valid', 400)
    }

    const changes = {}
    if (name !== undefined) changes.nama = name.trim()
    if (email !== undefined) {
      changes.email = email.trim().toLowerCase()
      const owner = await User.findOne({ email: changes.email })
      if (owner && !owner._id.equals(req.user._id)) {
        throw new AppError('Email sudah digunakan akun lain', 409)
      }
    }

    Object.assign(req.user, changes)
    await req.user.save()
    return sendSuccess(res, 200, 'Profil berhasil diperbarui', publicUser(req.user))
  }),
)

userRouter.patch(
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
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body
    const user = await User.findById(req.user._id).select('+password')
    if (!user) throw new AppError('Pengguna tidak ditemukan', 404)
    if (!(await bcrypt.compare(currentPassword, user.password))) {
      throw new AppError('Password lama tidak sesuai', 400)
    }

    user.password = newPassword
    await user.save()
    return sendSuccess(res, 200, 'Password berhasil diperbarui', null)
  }),
)
