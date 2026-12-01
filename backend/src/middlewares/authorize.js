import AppError from '../utils/AppError.js'

const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('Akses ditolak. Peran Anda tidak diizinkan.', 403))
    }
    return next()
  }

export default authorize
