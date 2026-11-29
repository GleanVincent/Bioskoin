import mongoose from 'mongoose'

const pointSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tipe: { type: String, required: true, enum: ['masuk', 'keluar'] },
    jumlah: { type: Number, required: true, min: 1 },
    keterangan: { type: String, required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  },
  { timestamps: true, collection: 'points' },
)

pointSchema.index({ user: 1, createdAt: -1 })

const Point = mongoose.model('Point', pointSchema)

export default Point
