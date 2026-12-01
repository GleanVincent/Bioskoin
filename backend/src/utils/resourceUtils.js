import mongoose from 'mongoose'
import AppError from './AppError.js'

export const sendSuccess = (res, statusCode, message, data) =>
  res.status(statusCode).json({ success: true, message, data })

export const assertObjectId = (value, label) => {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
    throw new AppError(`${label} tidak valid`, 400)
  }
  return new mongoose.Types.ObjectId(value)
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

export const ensureBody = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('Body request harus berupa objek JSON', 400)
  }
}
