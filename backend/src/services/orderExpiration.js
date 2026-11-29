import Order from '../models/Order.js'
import Seat from '../models/Seat.js'

export const orderPaymentWindowMs = 15 * 60 * 1000

const releaseOrderSeats = (order) =>
  Seat.updateMany(
    { schedule: order.schedule, order: order._id, status: 'dipesan' },
    { $set: { status: 'tersedia' }, $unset: { order: 1 } },
  )

export const expirePendingOrders = async (now = new Date(), orderId) => {
  const cutoff = new Date(now.getTime() - orderPaymentWindowMs)
  const orderFilter = orderId ? { _id: orderId } : {}
  const pendingOrders = await Order.find({
    ...orderFilter,
    status: 'menunggu_pembayaran',
    createdAt: { $lte: cutoff },
  }).select('_id schedule').lean()

  let expiredCount = 0
  for (const order of pendingOrders) {
    const result = await Order.updateOne(
      {
        _id: order._id,
        status: 'menunggu_pembayaran',
        createdAt: { $lte: cutoff },
      },
      { $set: { status: 'kedaluwarsa' } },
    )
    if (result.modifiedCount === 1) expiredCount += 1
  }

  const expiredOrders = await Order.find({
    ...orderFilter,
    status: 'kedaluwarsa',
  }).select('_id schedule').lean()
  for (const order of expiredOrders) {
    await releaseOrderSeats(order)
  }

  return expiredCount
}
