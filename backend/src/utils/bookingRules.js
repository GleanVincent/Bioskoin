import AppError from './AppError.js'

export const bookingCutoffMs = 10 * 60 * 1000

const localMidnight = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate())

export const localDateKey = (date = new Date()) => {
  const parsed = date instanceof Date ? date : new Date(date)
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`
}

export const isMovieShowingOnDate = (movie, dateOrKey = new Date()) => {
  if (!movie || movie.status !== 'tayang') return false
  if (!movie.tayangSampai) return true
  const targetKey = typeof dateOrKey === 'string'
    ? dateOrKey
    : localDateKey(new Date(dateOrKey))
  return targetKey <= movie.tayangSampai
}

export const isBookingOpen = (startsAt, now = new Date()) => {
  const startTime = new Date(startsAt).getTime()
  return Number.isFinite(startTime) && startTime - now.getTime() >= bookingCutoffMs
}

export const isWithinBookingWindow = (startsAt, now = new Date()) => {
  const start = new Date(startsAt)
  if (!Number.isFinite(start.getTime())) return false

  const today = localMidnight(now)
  const lastDay = new Date(today)
  lastDay.setDate(lastDay.getDate() + 4)
  const scheduleDay = localMidnight(start)

  return scheduleDay >= today && scheduleDay <= lastDay
}

export const validateSeatSelection = (kursi, studio) => {
  if (!Array.isArray(kursi) || kursi.length < 1 || kursi.length > 6) {
    throw new AppError('Pilih 1 sampai 6 kursi', 400)
  }

  const normalized = kursi.map((seat) => {
    if (typeof seat !== 'string' || seat.trim() === '') {
      throw new AppError('Kode kursi harus berupa teks', 400)
    }
    return seat.trim().toUpperCase()
  })

  if (new Set(normalized).size !== normalized.length) {
    throw new AppError('Kursi tidak boleh duplikat', 400)
  }

  for (const seat of normalized) {
    const match = /^([A-Z])([1-9]|[12]\d|30)$/.exec(seat)
    if (!match) throw new AppError(`Kode kursi ${seat} tidak valid`, 400)

    const rowIndex = match[1].charCodeAt(0) - 65
    const column = Number(match[2])
    if (rowIndex >= studio.jumlahBaris || column > studio.jumlahKolom) {
      throw new AppError(`Kursi ${seat} tidak tersedia di studio ini`, 400)
    }
  }

  return normalized
}
