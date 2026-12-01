const errorHandler = (error, req, res, _next) => {
  const duplicateError =
    error.code === 11000
      ? error
      : error.writeErrors?.find((writeError) => writeError.err?.code === 11000)?.err
  const duplicateBookedSeat =
    duplicateError?.keyPattern?.schedule !== undefined &&
    (duplicateError?.keyPattern?.kursi !== undefined ||
      duplicateError?.keyPattern?.kode !== undefined)
  const validationError = error.name === 'ValidationError' || error.name === 'CastError'
  const statusCode = duplicateError
    ? 409
    : validationError
      ? 400
      : error.statusCode || error.status || 500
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

  if (statusCode >= 500) {
    console.error(error)
  }

  res.status(statusCode).json({
    success: false,
    message,
    data: null,
  })
}

export default errorHandler
