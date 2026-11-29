import jwt from 'jsonwebtoken'
import { config } from '../config/env.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'

const protect = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization

  if (!authorization || !authorization.startsWith('Bearer ')) {
    throw new AppError('Token tidak ditemukan. Sertakan Bearer token.', 401)
  }

  const token = authorization.slice('Bearer '.length).trim()
  if (!token) {
    throw new AppError('Token tidak ditemukan. Sertakan Bearer token.', 401)
  }

  let payload
  try {
    payload = jwt.verify(token, config.jwtSecret)
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError('Token sudah kedaluwarsa. Silakan login kembali.', 401)
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new AppError('Token tidak valid.', 401)
    }
    throw error
  }

  const user = await User.findById(payload.id)
  if (!user) {
    throw new AppError('Token tidak valid. Pengguna tidak ditemukan.', 401)
  }

  req.user = user
  next()
})

export default protect
