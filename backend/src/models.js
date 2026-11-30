import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const { Schema } = mongoose
const { ObjectId } = Schema.Types

// 1. Pengguna
const userSchema = new Schema(
  {
    nama: { type: String, required: true, minlength: 2, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
    password: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: ['pelanggan', 'admin'] },
    poin: { type: Number, required: true, default: 0, min: 0 },
  },
  { timestamps: true, collection: 'users' },
)
userSchema.index({ email: 1 }, { unique: true })
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return
  this.password = await bcrypt.hash(this.password, 10)
})
export const User = mongoose.model('User', userSchema)

// 2. Film
const movieSchema = new Schema(
  {
    judul: { type: String, required: true },
    sinopsis: { type: String, required: true },
    genre: { type: [String], required: true },
    durasiMenit: { type: Number, required: true, min: 1 },
    rating: { type: Number, min: 0, max: 10 },
    posterUrl: { type: String },
    status: { type: String, required: true, enum: ['tayang', 'nonaktif'] },
  },
  { timestamps: true, collection: 'movies' },
)
movieSchema.index({ judul: 'text' })
movieSchema.index({ genre: 1 })
export const Movie = mongoose.model('Movie', movieSchema)

// 3. Bioskop & Studio
const cinemaSchema = new Schema(
  {
    nama: { type: String, required: true },
    kota: { type: String, required: true },
    alamat: { type: String, required: true },
  },
  { timestamps: false, collection: 'cinemas' },
)
export const Cinema = mongoose.model('Cinema', cinemaSchema)

const studioSchema = new Schema(
  {
    cinema: { type: ObjectId, ref: 'Cinema', required: true },
    nama: { type: String, required: true, trim: true },
    tipe: { type: String, required: true, enum: ['REGULAR', 'PREMIUM', 'IMAX'], default: 'REGULAR' },
    jumlahBaris: { type: Number, required: true, min: 1, max: 26 },
    jumlahKolom: { type: Number, required: true, min: 1, max: 30 },
  },
  { timestamps: false, collection: 'studios' },
)
studioSchema.index({ cinema: 1, nama: 1 }, { unique: true })
export const Studio = mongoose.model('Studio', studioSchema)

// 4. Jadwal & Kursi
const scheduleSchema = new Schema(
  {
    movie: { type: ObjectId, ref: 'Movie', required: true },
    cinema: { type: ObjectId, ref: 'Cinema', required: true },
    studio: { type: ObjectId, ref: 'Studio', required: true },
    mulai: { type: Date, required: true },
    selesai: { type: Date, required: true },
    harga: { type: Number, required: true, min: 0 },
  },
  { timestamps: true, collection: 'schedules' },
)
scheduleSchema.index({ movie: 1, mulai: 1 })
scheduleSchema.index({ studio: 1, mulai: 1 })
export const Schedule = mongoose.model('Schedule', scheduleSchema)

const seatSchema = new Schema(
  {
    schedule: { type: ObjectId, ref: 'Schedule', required: true },
    kode: { type: String, required: true },
    status: { type: String, required: true, enum: ['tersedia', 'dipesan'], default: 'tersedia' },
    order: {
      type: ObjectId,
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
export const Seat = mongoose.model('Seat', seatSchema)

// 5. Promo, Pesanan, Pembayaran & Poin
const promoSchema = new Schema(
  {
    kode: { type: String, required: true, uppercase: true },
    nama: { type: String, required: true },
    tipe: {
      type: String,
      required: true,
      enum: ['potongan_persen', 'potongan_nominal', 'bundling', 'buy1get1', 'buy2get1'],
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
export const Promo = mongoose.model('Promo', promoSchema)

const orderSchema = new Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    schedule: { type: ObjectId, ref: 'Schedule', required: true },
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
      enum: ['menunggu_pembayaran', 'dibayar', 'dibatalkan', 'kedaluwarsa'],
    },
    kodeTiket: { type: String, required: true },
  },
  { timestamps: true, collection: 'orders' },
)
orderSchema.index({ kodeTiket: 1 }, { unique: true })
orderSchema.index({ user: 1, createdAt: -1 })
orderSchema.index({ status: 1, createdAt: 1 })
export const Order = mongoose.model('Order', orderSchema)

const paymentSchema = new Schema(
  {
    order: { type: ObjectId, ref: 'Order', required: true },
    user: { type: ObjectId, ref: 'User', required: true },
    metode: { type: String, required: true },
    jumlah: { type: Number, required: true },
    status: { type: String, required: true, enum: ['berhasil', 'gagal'] },
  },
  { timestamps: true, collection: 'payments' },
)
paymentSchema.index({ order: 1 })
paymentSchema.index({ status: 1, createdAt: -1 })
export const Payment = mongoose.model('Payment', paymentSchema)

const pointSchema = new Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    tipe: { type: String, required: true, enum: ['masuk', 'keluar'] },
    jumlah: { type: Number, required: true, min: 1 },
    keterangan: { type: String, required: true },
    order: { type: ObjectId, ref: 'Order' },
  },
  { timestamps: true, collection: 'points' },
)
pointSchema.index({ user: 1, createdAt: -1 })
export const Point = mongoose.model('Point', pointSchema)
