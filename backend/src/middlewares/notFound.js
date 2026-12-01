import AppError from '../utils/AppError.js'

const notFound = (req, res, next) => {
  next(new AppError(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`, 404))
}

export default notFound
