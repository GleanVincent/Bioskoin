import mongoose from 'mongoose'

const seatSchema = new mongoose.Schema(
  {
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      required: true,
    },
    kode: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: ['tersedia', 'dipesan'],
      default: 'tersedia',
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: function requireOrderForBookedSeat() {
        return this.status === 'dipesan'
      },
    },
  },
  { timestamps: false, collection: 'seats' },
)

seatSchema.index({ schedule: 1, kode: 1 }, { unique: true })
seatSchema.index({ schedule: 1, status: 1 })

const Seat = mongoose.model('Seat', seatSchema)

export default Seat
