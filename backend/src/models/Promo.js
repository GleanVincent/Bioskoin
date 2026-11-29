import mongoose from 'mongoose'

const promoSchema = new mongoose.Schema(
  {
    kode: { type: String, required: true, uppercase: true },
    nama: { type: String, required: true },
    tipe: {
      type: String,
      required: true,
      enum: [
        'potongan_persen',
        'potongan_nominal',
        'bundling',
        'buy1get1',
        'buy2get1',
      ],
    },
    nilai: { type: Number, required: true, min: 0 },
    minKursi: { type: Number, required: true, min: 1 },
    berlakuDari: { type: Date, required: true },
    berlakuSampai: { type: Date, required: true },
    aktif: { type: Boolean, required: true },
    deskripsi: { type: String, default: '' },
  },
  { timestamps: false, collection: 'promos' },
)

promoSchema.index({ kode: 1 }, { unique: true })

const Promo = mongoose.model('Promo', promoSchema)

export default Promo
