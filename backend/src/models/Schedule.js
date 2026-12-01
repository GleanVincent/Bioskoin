import mongoose from 'mongoose'

const scheduleSchema = new mongoose.Schema(
  {
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true,
    },
    cinema: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cinema',
      required: true,
    },
    studio: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Studio',
      required: true,
    },
    mulai: { type: Date, required: true },
    selesai: { type: Date, required: true },
    harga: { type: Number, required: true, min: 0 },
  },
  { timestamps: true, collection: 'schedules' },
)

scheduleSchema.index({ movie: 1, mulai: 1 })
scheduleSchema.index({ studio: 1, mulai: 1 })

const Schedule = mongoose.model('Schedule', scheduleSchema)

export default Schedule
