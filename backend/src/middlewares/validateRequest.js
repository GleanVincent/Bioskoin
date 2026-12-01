import { body, checkExact, validationResult } from 'express-validator'
import AppError from '../utils/AppError.js'

export const validateRequest = ({
  body: bodyValidators = [],
  query: queryValidators = [],
  params: paramValidators = [],
} = {}) => {
  const exactValidators = []
  if (bodyValidators.length > 0) {
    exactValidators.push(checkExact(bodyValidators, {
      locations: ['body'],
      message: 'Field body tidak dikenal',
    }))
  }
  if (queryValidators.length > 0) {
    exactValidators.push(checkExact(queryValidators, {
      locations: ['query'],
      message: 'Parameter query tidak dikenal',
    }))
  }

  return [
    ...(bodyValidators.length > 0
      ? [body().isObject({ strict: true }).withMessage('Body harus berupa objek JSON')]
      : []),
    ...bodyValidators,
    ...queryValidators,
    ...paramValidators,
    ...exactValidators,
    (req, res, next) => {
      const errors = validationResult(req).array()
      if (errors.length === 0) return next()
      const messages = [...new Set(errors.map((error) => error.msg))]
      return next(new AppError(`Validasi input gagal: ${messages.join('; ')}`, 400))
    },
  ]
}
