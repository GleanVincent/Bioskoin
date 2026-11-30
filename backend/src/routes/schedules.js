import { Router } from 'express'
import { body, param, query } from 'express-validator'
import { isBookingOpen } from '../booking.js'
import {
  AppError,
  assertObjectId,
  asyncHandler,
  ensureBody,
  rejectUnknownFields,
  requireNumber,
  sendSuccess,
} from '../helpers.js'
import { adminOnly, validateRequest } from '../middleware.js'
import { Cinema, Movie, Order, Schedule, Seat, Studio } from '../models.js'

const router = Router()
const fields = ['movieId', 'cinemaId', 'studioId', 'date', 'time', 'price']
const localMidnight = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())
const formatDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const formatTime = (date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

const parseStartTime = (dateValue, timeValue, enforceWindow = true) => {
  if (
    typeof dateValue !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue) ||
    typeof timeValue !== 'string' || !/^\d{2}:\d{2}$/.test(timeValue)
  ) {
    throw new AppError('Tanggal harus YYYY-MM-DD dan waktu harus HH:mm', 400)
  }
  const [year, month, day] = dateValue.split('-').map(Number)
  const [hour, minute] = timeValue.split(':').map(Number)
  const start = new Date(year, month - 1, day, hour, minute)
  if (start.getFullYear() !== year || start.getMonth() !== month - 1 || start.getDate() !== day || hour > 23 || minute > 59) {
    throw new AppError('Tanggal atau waktu jadwal tidak valid', 400)
  }
  if (enforceWindow) {
    const today = localMidnight(new Date())
    const lastDay = new Date(today)
    lastDay.setDate(lastDay.getDate() + 4)
    const scheduleDay = localMidnight(start)
    if (scheduleDay < today || scheduleDay > lastDay) {
      throw new AppError('Jadwal hanya boleh dibuat untuk hari ini sampai 4 hari ke depan', 400)
    }
  }
  return start
}

const scheduleResponse = (schedule) => {
  const { movie, cinema, studio } = schedule
  const movieId = movie?._id ? movie._id.toString() : movie.toString()
  const cinemaId = cinema?._id ? cinema._id.toString() : cinema.toString()
  const studioId = studio?._id ? studio._id.toString() : studio.toString()
  return {
    id: schedule._id.toString(),
    movieId,
    cinemaId,
    studioId,
    date: formatDate(schedule.mulai),
    time: formatTime(schedule.mulai),
    price: schedule.harga,
    bookingOpen: isBookingOpen(schedule.mulai),
    movie: movie?.judul
      ? { id: movieId, title: movie.judul, genre: movie.genre, durationMinutes: movie.durasiMenit, rating: movie.rating, posterUrl: movie.posterUrl || '', synopsis: movie.sinopsis }
      : undefined,
    cinema: cinema?.nama ? { id: cinemaId, name: cinema.nama, city: cinema.kota, address: cinema.alamat } : undefined,
    studio: studio?.nama
      ? { id: studioId, name: studio.nama, type: studio.tipe, rows: studio.jumlahBaris, seatsPerRow: studio.jumlahKolom }
      : undefined,
  }
}

const loadSchedule = (q) => q.populate('movie').populate('cinema').populate('studio')

const getReferences = async (value, current) => {
  const movie = await Movie.findById(value.movieId || current.movie)
  if (!movie) throw new AppError('Film tidak ditemukan', 404)
  if (movie.status !== 'tayang') throw new AppError('Film tidak sedang tayang', 400)

  const cinema = await Cinema.findById(value.cinemaId || current.cinema)
  if (!cinema) throw new AppError('Bioskop tidak ditemukan', 404)

  const studio = await Studio.findById(value.studioId || current.studio)
  if (!studio) throw new AppError('Studio tidak ditemukan', 404)
  if (!studio.cinema.equals(cinema._id)) throw new AppError('Studio bukan bagian dari bioskop yang dipilih', 400)
  return { movie, cinema, studio }
}

const validateSchedule = (bodyData, current) => {
  ensureBody(bodyData)
  rejectUnknownFields(bodyData, fields)
  if (current && Object.keys(bodyData).length === 0) {
    throw new AppError('Isi minimal satu field jadwal yang akan diubah', 400)
  }
  const value = {
    movieId: current?.movie,
    cinemaId: current?.cinema,
    studioId: current?.studio,
    price: current?.harga,
  }
  if ('movieId' in bodyData) value.movieId = assertObjectId(bodyData.movieId, 'ID film')
  if ('cinemaId' in bodyData) value.cinemaId = assertObjectId(bodyData.cinemaId, 'ID bioskop')
  if ('studioId' in bodyData) value.studioId = assertObjectId(bodyData.studioId, 'ID studio')
  if ('price' in bodyData) value.price = requireNumber(bodyData.price, 'Harga tiket', { min: 0, max: 10000000 })

  const date = bodyData.date ?? (current ? formatDate(current.mulai) : undefined)
  const time = bodyData.time ?? (current ? formatTime(current.mulai) : undefined)
  const start = parseStartTime(date, time)
  if (!current && (!value.movieId || !value.cinemaId || !value.studioId || value.price === undefined)) {
    throw new AppError('Film, bioskop, studio, tanggal, waktu, dan harga wajib diisi', 400)
  }
  return { ...value, start }
}

const ensureNoConflict = async ({ studioId, start, end, excludedId }) => {
  const conflict = await Schedule.exists({
    studio: studioId,
    mulai: { $lt: end },
    selesai: { $gt: start },
    ...(excludedId ? { _id: { $ne: excludedId } } : {}),
  })
  if (conflict) throw new AppError('Studio sudah memiliki jadwal yang bentrok', 409)
}

const makeSeatRows = (scheduleId, studio) => {
  const rows = []
  for (let r = 0; r < studio.jumlahBaris; r += 1) {
    const letter = String.fromCharCode(65 + r)
    for (let c = 1; c <= studio.jumlahKolom; c += 1) {
      rows.push({ schedule: scheduleId, kode: `${letter}${c}`, status: 'tersedia' })
    }
  }
  return rows
}

const scheduleBody = [
  body('movieId').optional().isMongoId().withMessage('ID film tidak valid'),
  body('cinemaId').optional().isMongoId().withMessage('ID bioskop tidak valid'),
  body('studioId').optional().isMongoId().withMessage('ID studio tidak valid'),
  body('date').optional().isISO8601({ strict: true, strictSeparator: true }).withMessage('date harus berformat YYYY-MM-DD'),
  body('time').optional().matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/).withMessage('time harus berformat HH:mm'),
  body('price').optional().isFloat({ min: 0, max: 10000000 }).withMessage('price harus angka antara 0 dan 10000000'),
]
const idParam = [param('id').isMongoId().withMessage('ID jadwal tidak valid')]

router.get(
  '/',
  validateRequest({
    query: [
      query('movieId').optional().isMongoId().withMessage('ID film tidak valid'),
      query('cinemaId').optional().isMongoId().withMessage('ID bioskop tidak valid'),
      query('date').optional().isISO8601({ strict: true, strictSeparator: true }).withMessage('date harus berformat YYYY-MM-DD'),
    ],
  }),
  asyncHandler(async (req, res) => {
    const from = localMidnight(new Date())
    const until = new Date(from)
    until.setDate(until.getDate() + 5)
    const filter = { mulai: { $gte: from, $lt: until } }

    if (req.query.movieId !== undefined) filter.movie = assertObjectId(req.query.movieId, 'ID film')
    if (req.query.cinemaId !== undefined) filter.cinema = assertObjectId(req.query.cinemaId, 'ID bioskop')
    if (req.query.date !== undefined) {
      const dateStart = parseStartTime(req.query.date, '00:00', false)
      const nextDay = new Date(dateStart)
      nextDay.setDate(nextDay.getDate() + 1)
      if (dateStart < from || dateStart >= until) return sendSuccess(res, 200, 'Daftar jadwal berhasil diambil', [])
      filter.mulai = { $gte: dateStart, $lt: nextDay }
    }

    const schedules = await loadSchedule(Schedule.find(filter).sort({ mulai: 1 }))
    return sendSuccess(res, 200, 'Daftar jadwal berhasil diambil', schedules.map(scheduleResponse))
  }),
)

router.get('/:id/seats', validateRequest({ params: idParam }), asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(assertObjectId(req.params.id, 'ID jadwal')).populate('studio')
  if (!schedule) throw new AppError('Jadwal tidak ditemukan', 404)
  if (!schedule.studio) throw new AppError('Studio jadwal tidak ditemukan', 404)

  const occupied = await Seat.find({ schedule: schedule._id, status: 'dipesan' }).select('kode').lean()
  const occupiedSet = new Set(occupied.map((seat) => seat.kode))
  const studio = schedule.studio
  const baris = Array.from({ length: studio.jumlahBaris }, (_, r) => {
    const kodeBaris = String.fromCharCode(65 + r)
    const kursi = Array.from({ length: studio.jumlahKolom }, (_, c) => {
      const kode = `${kodeBaris}${c + 1}`
      return { kode, status: occupiedSet.has(kode) ? 'terisi' : 'tersedia' }
    })
    return { kode: kodeBaris, kursi }
  })

  return sendSuccess(res, 200, 'Denah kursi berhasil diambil', {
    scheduleId: schedule._id.toString(),
    studioId: studio._id.toString(),
    jumlahBaris: studio.jumlahBaris,
    jumlahKolom: studio.jumlahKolom,
    baris,
  })
}))

router.get('/:id', validateRequest({ params: idParam }), asyncHandler(async (req, res) => {
  const schedule = await loadSchedule(Schedule.findById(assertObjectId(req.params.id, 'ID jadwal')))
  if (!schedule) throw new AppError('Jadwal tidak ditemukan', 404)
  return sendSuccess(res, 200, 'Detail jadwal berhasil diambil', scheduleResponse(schedule))
}))

router.post('/', ...adminOnly, validateRequest({ body: scheduleBody }), asyncHandler(async (req, res) => {
  const value = validateSchedule(req.body, null)
  const { movie, cinema, studio } = await getReferences(value)
  const end = new Date(value.start.getTime() + (movie.durasiMenit + 15) * 60_000)
  await ensureNoConflict({ studioId: studio._id, start: value.start, end })

  const schedule = await Schedule.create({
    movie: movie._id,
    cinema: cinema._id,
    studio: studio._id,
    mulai: value.start,
    selesai: end,
    harga: value.price,
  })
  try {
    await Seat.insertMany(makeSeatRows(schedule._id, studio), { ordered: true })
  } catch (error) {
    await Seat.deleteMany({ schedule: schedule._id })
    await schedule.deleteOne()
    throw error
  }
  await schedule.populate(['movie', 'cinema', 'studio'])
  return sendSuccess(res, 201, 'Jadwal berhasil ditambahkan', scheduleResponse(schedule))
}))

const updateSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(assertObjectId(req.params.id, 'ID jadwal'))
  if (!schedule) throw new AppError('Jadwal tidak ditemukan', 404)
  const value = validateSchedule(req.body, schedule)
  const { movie, cinema, studio } = await getReferences(value, schedule)
  const end = new Date(value.start.getTime() + (movie.durasiMenit + 15) * 60_000)
  await ensureNoConflict({ studioId: studio._id, start: value.start, end, excludedId: schedule._id })

  const studioChanged = !schedule.studio.equals(studio._id)
  const previous = {
    movie: schedule.movie,
    cinema: schedule.cinema,
    studio: schedule.studio,
    mulai: schedule.mulai,
    selesai: schedule.selesai,
    harga: schedule.harga,
  }
  let previousSeats
  if (studioChanged) {
    if (await Order.exists({ schedule: schedule._id }) || await Seat.exists({ schedule: schedule._id, status: 'dipesan' })) {
      throw new AppError('Studio jadwal tidak dapat diubah karena sudah memiliki pesanan atau kursi dipesan', 409)
    }
    previousSeats = await Seat.find({ schedule: schedule._id }).lean()
  }

  Object.assign(schedule, { movie: movie._id, cinema: cinema._id, studio: studio._id, mulai: value.start, selesai: end, harga: value.price })
  await schedule.save()

  if (studioChanged) {
    try {
      await Seat.deleteMany({ schedule: schedule._id })
      await Seat.insertMany(makeSeatRows(schedule._id, studio), { ordered: true })
    } catch (error) {
      try {
        Object.assign(schedule, previous)
        await schedule.save()
        await Seat.deleteMany({ schedule: schedule._id })
        if (previousSeats.length > 0) await Seat.insertMany(previousSeats, { ordered: true })
      } catch (rollbackError) {
        console.error('Pemulihan perubahan studio jadwal gagal:', rollbackError)
        throw new AppError('Perubahan gagal dan pemulihan data jadwal memerlukan pemeriksaan', 500)
      }
      throw error
    }
  }

  await schedule.populate(['movie', 'cinema', 'studio'])
  return sendSuccess(res, 200, 'Jadwal berhasil diperbarui', scheduleResponse(schedule))
})

router.put('/:id', ...adminOnly, validateRequest({ params: idParam, body: scheduleBody }), updateSchedule)
router.patch('/:id', ...adminOnly, validateRequest({ params: idParam, body: scheduleBody }), updateSchedule)

router.delete('/:id', ...adminOnly, validateRequest({ params: idParam }), asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(assertObjectId(req.params.id, 'ID jadwal'))
  if (!schedule) throw new AppError('Jadwal tidak ditemukan', 404)
  if (await Order.exists({ schedule: schedule._id })) {
    throw new AppError('Jadwal tidak dapat dihapus karena sudah memiliki pesanan', 409)
  }
  await Seat.deleteMany({ schedule: schedule._id })
  await schedule.deleteOne()
  return sendSuccess(res, 200, 'Jadwal berhasil dihapus', { id: schedule._id.toString(), deleted: true })
}))

export default router
