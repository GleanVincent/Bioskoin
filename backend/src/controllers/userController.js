import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import publicUser from '../utils/publicUser.js'

const isValidEmail = (email) =>
  typeof email === 'string' && /^\S+@\S+\.\S+$/.test(email.trim())

export const updateMe = async (req, res) => {
  const { name, email } = req.body

  if (name === undefined && email === undefined) {
    throw new AppError('Isi nama atau email yang ingin diubah', 400)
  }
  if (
    name !== undefined &&
    (typeof name !== 'string' || name.trim().length < 2)
  ) {
    throw new AppError('Nama wajib berisi minimal 2 karakter', 400)
  }
  if (email !== undefined && !isValidEmail(email)) {
    throw new AppError('Format email tidak valid', 400)
  }

  const changes = {}
  if (name !== undefined) changes.nama = name.trim()
  if (email !== undefined) changes.email = email.trim().toLowerCase()

  if (changes.email) {
    const emailOwner = await User.findOne({ email: changes.email })
    if (emailOwner && emailOwner._id.toString() !== req.user._id.toString()) {
      throw new AppError('Email sudah digunakan akun lain', 409)
    }
  }

  Object.assign(req.user, changes)
  await req.user.save()

  res.status(200).json({
    success: true,
    message: 'Profil berhasil diperbarui',
    data: publicUser(req.user),
  })
}

export const updatePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body

  if (typeof currentPassword !== 'string' || !currentPassword) {
    throw new AppError('Password lama wajib diisi', 400)
  }
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    throw new AppError('Password baru minimal 6 karakter', 400)
  }

  const user = await User.findById(req.user._id).select('+password')
  if (!user) {
    throw new AppError('Pengguna tidak ditemukan', 404)
  }
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw new AppError('Password lama tidak sesuai', 400)
  }

  user.password = newPassword
  await user.save()

  res.status(200).json({
    success: true,
    message: 'Password berhasil diperbarui',
    data: null,
  })
}
