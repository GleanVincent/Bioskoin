import { expirePendingOrders } from './src/booking.js'
import { config, connectDB } from './src/config.js'
import app from './src/app.js'

const expireOrders = () => {
  expirePendingOrders().catch((error) => {
    console.error('Gagal memperbarui pesanan kedaluwarsa:', error)
  })
}

const startServer = async () => {
  await connectDB()

  app.listen(config.port, () => {
    console.log(`Server BIOSKOIN berjalan di http://localhost:${config.port}`)
  })
  expireOrders()
  const expirationInterval = setInterval(expireOrders, 60 * 1000)
  expirationInterval.unref()
}

startServer().catch((error) => {
  console.error('Gagal menjalankan server:', error.message)
  process.exitCode = 1
})
