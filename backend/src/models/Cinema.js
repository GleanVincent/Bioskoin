import mongoose from 'mongoose'

const cinemaSchema = new mongoose.Schema(
  {
    nama: { type: String, required: true },
    kota: { type: String, required: true },
    alamat: { type: String, required: true },
  },
  { timestamps: false, collection: 'cinemas' },
)

const Cinema = mongoose.model('Cinema', cinemaSchema)

export default Cinema
