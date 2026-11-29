import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    nama: { type: String, required: true, minlength: 2, trim: true },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: /^\S+@\S+\.\S+$/,
    },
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

const User = mongoose.model('User', userSchema)

export default User
