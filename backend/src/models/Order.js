import mongoose from 'mongoose'

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      required: true,
    },
    kursi: {
      type: [String],
      required: true,
      default: undefined,
      validate: {
        validator: (kursi) => kursi.length >= 1 && kursi.length <= 6,
        message: 'Pesanan harus berisi 1 sampai 6 kursi',
      },
    },
    hargaSatuan: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    diskon: { type: Number, required: true },
    poinDipakai: { type: Number, required: true },
    total: { type: Number, required: true, min: 0 },
    kodePromo: { type: String, trim: true, uppercase: true },
    status: {
      type: String,
      required: true,
      enum: [
        'menunggu_pembayaran',
        'dibayar',
        'dibatalkan',
        'kedaluwarsa',
      ],
    },
    kodeTiket: { type: String, required: true },
  },
  { timestamps: true, collection: 'orders' },
)

orderSchema.index({ kodeTiket: 1 }, { unique: true })
orderSchema.index({ user: 1, createdAt: -1 })
orderSchema.index({ status: 1, createdAt: 1 })

const Order = mongoose.model('Order', orderSchema)

export default Order
