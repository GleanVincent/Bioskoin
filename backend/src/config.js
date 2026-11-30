import 'dotenv/config'
import mongoose from 'mongoose'

const required = ['MONGO_URI', 'JWT_SECRET', 'CLIENT_URL']
const missing = required.filter((name) => !process.env[name])
if (missing.length > 0) {
  throw new Error(`Variabel environment wajib diisi: ${missing.join(', ')}`)
}

const port = Number(process.env.PORT || 5000)
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT harus berupa angka antara 1 dan 65535')
}

export const config = Object.freeze({
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  port,
  clientUrl: process.env.CLIENT_URL,
  nodeEnv: process.env.NODE_ENV || 'development',
})

export const connectDB = async () => {
  try {
    await mongoose.connect(config.mongoUri)
    console.log('Berhasil terhubung ke MongoDB lokal')
  } catch (error) {
    console.error('Gagal terhubung ke MongoDB:', error.message)
    throw error
  }
}
