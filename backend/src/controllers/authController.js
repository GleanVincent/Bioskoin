import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { config } from '../config/env.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import publicUser from '../utils/publicUser.js'

const isValidEmail = (email) =>
  typeof email === 'string' && /^\S+@\S+\.\S+$/.test(email.trim())

const createToken = (userId) =>
  jwt.sign({ id: userId.toString() }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  })

export const register = async (req, res) => {
  const { name, email, password } = req.body

  if (typeof name !== 'string' || name.trim().length < 2) {
    throw new AppError('Nama wajib diisi minimal 2 karakter', 400)
  }
  if (!isValidEmail(email)) {
    throw new AppError('Format email tidak valid', 400)
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new AppError('Password minimal 6 karakter', 400)
  }

  const normalizedEmail = email.trim().toLowerCase()
  const existingUser = await User.findOne({ email: normalizedEmail })
  if (existingUser) {
    throw new AppError('Email sudah terdaftar', 409)
  }

  const user = await User.create({
    nama: name.trim(),
    email: normalizedEmail,
    password,
    role: 'pelanggan',
    poin: 0,
  })
  const token = createToken(user._id)

  res.status(201).json({
    success: true,
    message: 'Registrasi berhasil',
    data: { token, user: publicUser(user) },
  })
}

export const login = async (req, res) => {
  const { email, password } = req.body

  if (!isValidEmail(email) || typeof password !== 'string' || !password) {
    throw new AppError('Email atau password salah', 401)
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    '+password',
  )
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Email atau password salah', 401)
  }

  const token = createToken(user._id)

  res.status(200).json({
    success: true,
    message: 'Login berhasil',
    data: { token, user: publicUser(user) },
  })
}

export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Data pengguna berhasil diambil',
    data: publicUser(req.user),
  })
}
