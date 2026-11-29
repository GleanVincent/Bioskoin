import app from './src/app.js'
import { connectDB } from './src/config/db.js'
import { config } from './src/config/env.js'

const startServer = async () => {
  await connectDB()

  app.listen(config.port, () => {
    console.log(`Server BIOSKOIN berjalan di http://localhost:${config.port}`)
  })
}

startServer().catch((error) => {
  console.error('Gagal menjalankan server:', error.message)
  process.exitCode = 1
})
