import mongoose from 'mongoose'
import { config } from './env.js'

export const connectDB = async () => {
  try {
    await mongoose.connect(config.mongoUri)
    console.log('Berhasil terhubung ke MongoDB lokal')
  } catch (error) {
    console.error('Gagal terhubung ke MongoDB:', error.message)
    throw error
  }
}
