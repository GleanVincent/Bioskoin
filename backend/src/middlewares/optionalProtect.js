import protect from './protect.js'

const optionalProtect = (req, res, next) => {
  if (!req.headers.authorization) return next()
  return protect(req, res, next)
}

export default optionalProtect
