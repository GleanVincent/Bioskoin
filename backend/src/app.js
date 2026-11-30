import cors from 'cors'
import express from 'express'
import mongoSanitize from 'express-mongo-sanitize'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { config } from './config.js'
import { asyncHandler, sendSuccess } from './helpers.js'
import { authorize, errorHandler, notFound, protect } from './middleware.js'
import { Cinema, Movie, Order, Payment, Point, Promo, Schedule, Seat, Studio, User } from './models.js'
import adminRouter from './routes/admin.js'
import { authRouter, userRouter } from './routes/auth.js'
import { cinemaRouter, studioRouter } from './routes/cinemas.js'
import movieRouter from './routes/movies.js'
import { orderRouter, pointRouter } from './routes/orders.js'
import promoRouter from './routes/promos.js'
import scheduleRouter from './routes/schedules.js'

const app = express()

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) =>
    res.status(429).json({
      success: false,
      message: 'Terlalu banyak percobaan autentikasi. Coba lagi dalam 15 menit.',
      data: null,
    }),
})

app.use(helmet())
app.use(cors({ origin: config.clientUrl }))
app.use(express.json({ limit: '100kb' }))
app.use(mongoSanitize())

app.get('/api/health', (_req, res) =>
  sendSuccess(res, 200, 'API BIOSKOIN aktif', { status: 'ok' }),
)

app.use('/api/auth', authRateLimit, authRouter)
app.use('/api/users', userRouter)
app.use('/api/movies', movieRouter)
app.use('/api/cinemas', cinemaRouter)
app.use('/api/studios', studioRouter)
app.use('/api/schedules', scheduleRouter)
app.use('/api/promos', promoRouter)
app.use('/api/orders', orderRouter)
app.use('/api/points', pointRouter)
app.use('/api/admin', adminRouter)

if (config.nodeEnv === 'development') {
  const collections = {
    users: User,
    movies: Movie,
    cinemas: Cinema,
    studios: Studio,
    schedules: Schedule,
    promos: Promo,
    orders: Order,
    seats: Seat,
    payments: Payment,
    points: Point,
  }
  app.get('/api/dev/stats', asyncHandler(async (_req, res) => {
    const counts = await Promise.all(
      Object.entries(collections).map(async ([name, model]) => [name, await model.countDocuments()]),
    )
    return sendSuccess(res, 200, 'Statistik koleksi berhasil diambil', Object.fromEntries(counts))
  }))
  app.get('/api/dev/admin-check', protect, authorize('admin'), (_req, res) =>
    sendSuccess(res, 200, 'Akses admin berhasil diverifikasi', { authorized: true }),
  )
}

app.use(notFound)
app.use(errorHandler)

export default app
