import Cinema from '../models/Cinema.js'
import Movie from '../models/Movie.js'
import Order from '../models/Order.js'
import Payment from '../models/Payment.js'
import Point from '../models/Point.js'
import Promo from '../models/Promo.js'
import Schedule from '../models/Schedule.js'
import Seat from '../models/Seat.js'
import Studio from '../models/Studio.js'
import User from '../models/User.js'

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

const getDevStats = async (req, res) => {
  const counts = await Promise.all(
    Object.entries(collections).map(async ([name, model]) => [
      name,
      await model.countDocuments(),
    ]),
  )

  res.status(200).json({
    success: true,
    message: 'Statistik koleksi berhasil diambil',
    data: Object.fromEntries(counts),
  })
}

export default getDevStats
