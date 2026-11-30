import mongoose from 'mongoose'

export class AppError extends Error {
  constructor(message, statusCode) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.isOperational = true
    Error.captureStackTrace(this, this.constructor)
  }
}

export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next)

export const sendSuccess = (res, statusCode, message, data) =>
  res.status(statusCode).json({ success: true, message, data })

export const publicUser = (user) => ({
  id: user._id.toString(),
  name: user.nama,
  email: user.email,
  role: user.role,
  points: user.poin,
})

export const assertObjectId = (value, label) => {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
    throw new AppError(`${label} tidak valid`, 400)
  }
  return new mongoose.Types.ObjectId(value)
}

export const ensureBody = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Body request harus berupa objek JSON', 400)
  }
}

export const rejectUnknownFields = (body, allowedFields) => {
  const unknown = Object.keys(body).filter((key) => !allowedFields.includes(key))
  if (unknown.length > 0) {
    throw new AppError(`Field tidak dikenal: ${unknown.join(', ')}`, 400)
  }
}

export const requireText = (value, label, { min = 1, max = 200 } = {}) => {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) {
    throw new AppError(`${label} wajib berupa teks ${min}-${max} karakter`, 400)
  }
  return value.trim()
}

export const requireNumber = (value, label, { min = 0, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) => {
  const number = typeof value === 'number' ? value : Number(value)
  if (
    value === '' ||
    value === null ||
    value === undefined ||
    !Number.isFinite(number) ||
    number < min ||
    number > max ||
    (integer && !Number.isInteger(number))
  ) {
    throw new AppError(`${label} harus berupa angka antara ${min} dan ${max}`, 400)
  }
  return number
}

export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const parsePagination = (query) => {
  const page = query.page === undefined ? 1 : Number(query.page)
  const limit = query.limit === undefined ? 10 : Number(query.limit)
  if (!Number.isInteger(page) || page < 1) throw new AppError('page harus bilangan bulat positif', 400)
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError('limit harus bilangan bulat antara 1 dan 100', 400)
  }
  return { page, limit, skip: (page - 1) * limit }
}
