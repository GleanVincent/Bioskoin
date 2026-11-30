import { body, checkExact, validationResult } from 'express-validator'
import jwt from 'jsonwebtoken'
import { config } from './config.js'
import { AppError, asyncHandler } from './helpers.js'
import { User } from './models.js'

export const protect = asyncHandler(async (req, _res, next) => {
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

export const optionalProtect = (req, res, next) =>
  req.headers.authorization ? protect(req, res, next) : next()

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError('Akses ditolak. Peran Anda tidak diizinkan.', 403))
  }
  return next()
}

export const adminOnly = [protect, authorize('admin')]

export const validateRequest = ({
  body: bodyValidators = [],
  query: queryValidators = [],
  params: paramValidators = [],
} = {}) => {
  const exactValidators = []
  if (bodyValidators.length > 0) {
    exactValidators.push(checkExact(bodyValidators, { locations: ['body'], message: 'Field body tidak dikenal' }))
  }
  if (queryValidators.length > 0) {
    exactValidators.push(checkExact(queryValidators, { locations: ['query'], message: 'Parameter query tidak dikenal' }))
  }

  return [
    ...(bodyValidators.length > 0
      ? [body().isObject({ strict: true }).withMessage('Body harus berupa objek JSON')]
      : []),
    ...bodyValidators,
    ...queryValidators,
    ...paramValidators,
    ...exactValidators,
    (req, _res, next) => {
      const errors = validationResult(req).array()
      if (errors.length === 0) return next()
      const messages = [...new Set(errors.map((error) => error.msg))]
      return next(new AppError(`Validasi input gagal: ${messages.join('; ')}`, 400))
    },
  ]
}

export const notFound = (req, _res, next) => {
  next(new AppError(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`, 404))
}

export const errorHandler = (error, _req, res, _next) => {
  const duplicateError =
    error.code === 11000
      ? error
      : error.writeErrors?.find((writeError) => writeError.err?.code === 11000)?.err
  const duplicateBookedSeat =
    duplicateError?.keyPattern?.schedule !== undefined &&
    (duplicateError?.keyPattern?.kursi !== undefined || duplicateError?.keyPattern?.kode !== undefined)
  const validationError = error.name === 'ValidationError' || error.name === 'CastError'
  const statusCode = duplicateError ? 409 : validationError ? 400 : error.statusCode || error.status || 500
  const message = duplicateBookedSeat
    ? 'Kursi sudah dipesan'
    : duplicateError
      ? 'Data dengan nilai unik tersebut sudah ada'
      : validationError
        ? 'Data yang dikirim tidak memenuhi validasi'
        : error.type === 'entity.parse.failed'
          ? 'Format JSON tidak valid'
          : statusCode >= 500
            ? 'Terjadi kesalahan pada server'
            : error.message

  if (statusCode >= 500) console.error(error)
  res.status(statusCode).json({ success: false, message, data: null })
}
