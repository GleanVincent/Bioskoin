import app from './src/app.js'
import { connectDB } from './src/config/db.js'
import { config } from './src/config/env.js'
import { expirePendingOrders } from './src/services/orderExpiration.js'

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
