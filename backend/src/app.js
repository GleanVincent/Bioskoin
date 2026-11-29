import cors from 'cors'
import express from 'express'
import { config } from './config/env.js'
import errorHandler from './middlewares/errorHandler.js'
import notFound from './middlewares/notFound.js'
import authRoutes from './routes/authRoutes.js'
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

app.use(cors({ origin: config.clientUrl }))
app.use(express.json())
app.use('/api', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/movies', movieRoutes)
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
