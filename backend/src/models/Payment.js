import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    metode: { type: String, required: true },
    jumlah: { type: Number, required: true },
    status: { type: String, required: true, enum: ['berhasil', 'gagal'] },
  },
  { timestamps: true, collection: 'payments' },
)

paymentSchema.index({ order: 1 })
paymentSchema.index({ status: 1, createdAt: -1 })

const Payment = mongoose.model('Payment', paymentSchema)

export default Payment
