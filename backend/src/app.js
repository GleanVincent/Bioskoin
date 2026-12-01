import cors from 'cors'
import express from 'express'
import mongoSanitize from 'express-mongo-sanitize'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import { config } from './config/env.js'
import errorHandler from './middlewares/errorHandler.js'
import notFound from './middlewares/notFound.js'
import authRoutes from './routes/authRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import cinemaRoutes from './routes/cinemaRoutes.js'
import devRoutes from './routes/devRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import movieRoutes from './routes/movieRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import pointRoutes from './routes/pointRoutes.js'
import promoRoutes from './routes/promoRoutes.js'
import scheduleRoutes from './routes/scheduleRoutes.js'
import studioRoutes from './routes/studioRoutes.js'
import userRoutes from './routes/userRoutes.js'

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
app.use('/api/movies', express.json({ limit: '300kb' }), mongoSanitize(), movieRoutes)
app.use(express.json({ limit: '100kb' }))
app.use(mongoSanitize())
app.use('/api', healthRoutes)
app.use('/api/auth', authRateLimit, authRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/users', userRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/points', pointRoutes)
app.use('/api/cinemas', cinemaRoutes)
app.use('/api/studios', studioRoutes)
app.use('/api/schedules', scheduleRoutes)
app.use('/api/promos', promoRoutes)
if (config.nodeEnv === 'development') {
  app.use('/api/dev', devRoutes)
}
app.use(notFound)
app.use(errorHandler)

export default app
