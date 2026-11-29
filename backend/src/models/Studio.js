import mongoose from 'mongoose'

const studioSchema = new mongoose.Schema(
  {
    cinema: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cinema',
      required: true,
    },
    nama: { type: String, required: true, trim: true },
    tipe: {
      type: String,
      required: true,
      enum: ['REGULAR', 'PREMIUM', 'IMAX'],
      default: 'REGULAR',
    },
    jumlahBaris: { type: Number, required: true, min: 1, max: 26 },
    jumlahKolom: { type: Number, required: true, min: 1, max: 30 },
  },
  { timestamps: false, collection: 'studios' },
)

studioSchema.index({ cinema: 1, nama: 1 }, { unique: true })

const Studio = mongoose.model('Studio', studioSchema)

export default Studio
