import mongoose from 'mongoose'

const movieSchema = new mongoose.Schema(
  {
    judul: { type: String, required: true },
    sinopsis: { type: String, required: true },
    genre: { type: [String], required: true },
    durasiMenit: { type: Number, required: true, min: 1 },
    rating: { type: Number, min: 0, max: 10 },
    posterUrl: { type: String },
    status: { type: String, required: true, enum: ['tayang', 'nonaktif'] },
    tayangSampai: { type: String, default: null },
  },
  { timestamps: true, collection: 'movies' },
)

movieSchema.index({ judul: 'text' })
movieSchema.index({ genre: 1 })

const Movie = mongoose.model('Movie', movieSchema)

export default Movie
