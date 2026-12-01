import assert from 'node:assert/strict'
import 'dotenv/config'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import app from '../src/app.js'
import { config } from '../src/config/env.js'
import { connectDB } from '../src/config/db.js'
import Cinema from '../src/models/Cinema.js'
import Movie from '../src/models/Movie.js'
import Order from '../src/models/Order.js'
import Payment from '../src/models/Payment.js'
import Schedule from '../src/models/Schedule.js'
import Studio from '../src/models/Studio.js'
import User from '../src/models/User.js'

const fixture = {}
let server

const utcDayRange = (date) => {
  const start = new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  ))
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 1)
  return { start, end }
}

const request = async (baseUrl, path, token, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  return { response, body: await response.json() }
}

const main = async () => {
  try {
    await connectDB()
    const now = new Date()
    const { start, end } = utcDayRange(now)
    const [baseMovies, baseUsers, baseTodayOrders, baseRevenueResult] = await Promise.all([
      Movie.countDocuments(),
      User.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: start, $lt: end } }),
      Payment.aggregate([
        { $match: { status: 'berhasil' } },
        { $group: { _id: null, total: { $sum: '$jumlah' } } },
      ]),
    ])
    const baseRevenue = baseRevenueResult[0]?.total || 0
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`

    fixture.admin = await User.create({
      nama: `Admin Uji ${suffix}`,
      email: `admin-${suffix}@example.com`,
      password: 'rahasia123',
      role: 'admin',
    })
    fixture.customer = await User.create({
      nama: `Pelanggan Uji ${suffix}`,
      email: `customer-${suffix}@example.com`,
      password: 'rahasia123',
      role: 'pelanggan',
    })
    fixture.movie = await Movie.create({
      judul: `Film Admin Uji ${suffix}`,
      sinopsis: 'Film untuk pengujian endpoint admin.',
      genre: ['Drama'],
      durasiMenit: 90,
      rating: 7,
      status: 'tayang',
    })
    fixture.cinema = await Cinema.create({
      nama: `Bioskop Admin Uji ${suffix}`,
      kota: 'Palembang',
      alamat: 'Alamat pengujian',
    })
    fixture.studio = await Studio.create({
      cinema: fixture.cinema._id,
      nama: `Studio Admin Uji ${suffix}`,
      tipe: 'REGULAR',
      jumlahBaris: 1,
      jumlahKolom: 6,
    })
    const startsAt = new Date(Date.now() + 60 * 60 * 1000)
    fixture.schedule = await Schedule.create({
      movie: fixture.movie._id,
      cinema: fixture.cinema._id,
      studio: fixture.studio._id,
      mulai: startsAt,
      selesai: new Date(startsAt.getTime() + 90 * 60 * 1000),
      harga: 50000,
    })
    const createOrder = (status, kursi, suffixOrder) => Order.create({
      user: fixture.customer._id,
      schedule: fixture.schedule._id,
      kursi,
      hargaSatuan: 50000,
      subtotal: kursi.length * 50000,
      diskon: 0,
      poinDipakai: 0,
      total: kursi.length * 50000,
      status,
      kodeTiket: `BKS-ADMIN-${suffixOrder}`,
    })
    fixture.paidOrder = await createOrder('dibayar', ['A1', 'A2'], suffix)
    fixture.pendingOrder = await createOrder('menunggu_pembayaran', ['A3'], `${suffix}-pending`)
    fixture.oldOrder = await createOrder('dibayar', ['A4'], `${suffix}-old`)
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    await Order.collection.updateOne(
      { _id: fixture.oldOrder._id },
      { $set: { createdAt: yesterday } },
    )
    fixture.successPayment = await Payment.create({
      order: fixture.paidOrder._id,
      user: fixture.customer._id,
      metode: 'QRIS_SIMULASI',
      jumlah: 12000,
      status: 'berhasil',
    })
    fixture.failedPayment = await Payment.create({
      order: fixture.pendingOrder._id,
      user: fixture.customer._id,
      metode: 'QRIS_SIMULASI',
      jumlah: 9000,
      status: 'gagal',
    })
    fixture.oldPayment = await Payment.create({
      order: fixture.oldOrder._id,
      user: fixture.customer._id,
      metode: 'QRIS_SIMULASI',
      jumlah: 7000,
      status: 'berhasil',
    })
    await Payment.collection.updateOne(
      { _id: fixture.oldPayment._id },
      { $set: { createdAt: yesterday, updatedAt: yesterday } },
    )

    const adminToken = jwt.sign(
      { id: fixture.admin._id.toString() },
      config.jwtSecret,
      { expiresIn: '5m' },
    )
    const customerToken = jwt.sign(
      { id: fixture.customer._id.toString() },
      config.jwtSecret,
      { expiresIn: '5m' },
    )
    server = app.listen(0, '127.0.0.1')
    await new Promise((resolve, reject) => {
      server.once('listening', resolve)
      server.once('error', reject)
    })
    const baseUrl = `http://127.0.0.1:${server.address().port}/api`

    const stats = await request(baseUrl, '/admin/stats', adminToken)
    assert.equal(stats.response.status, 200)
    assert.equal(stats.body.data.totalFilm, baseMovies + 1)
    assert.equal(stats.body.data.totalPengguna, baseUsers + 2)
    assert.equal(stats.body.data.pemesananHariIni, baseTodayOrders + 2)
    assert.equal(stats.body.data.totalPendapatan, baseRevenue + 19000)
    assert.ok(stats.body.data.filmTerlaris.jumlahTiket >= 3)

    const orders = await request(
      baseUrl,
      `/admin/orders?status=dibayar&tanggal=${now.toISOString().slice(0, 10)}&limit=1`,
      adminToken,
    )
    assert.equal(orders.response.status, 200)
    assert.equal(orders.body.data.pagination.limit, 1)
    assert.ok(orders.body.data.pagination.total >= 1)
    assert.equal(orders.body.data.items.length, 1)
    assert.equal(orders.body.data.items[0].status, 'dibayar')

    const payments = await request(
      baseUrl,
      `/admin/payments?status=berhasil&tanggal=${now.toISOString().slice(0, 10)}`,
      adminToken,
    )
    assert.equal(payments.response.status, 200)
    assert.ok(payments.body.data.items.some(
      (payment) => payment.id === fixture.successPayment._id.toString(),
    ))
    assert.ok(payments.body.data.items.every((payment) => payment.status === 'berhasil'))

    const users = await request(baseUrl, '/admin/users', adminToken)
    assert.equal(users.response.status, 200)
    const listedCustomer = users.body.data.find(
      (user) => user.id === fixture.customer._id.toString(),
    )
    assert.ok(listedCustomer)
    assert.equal(Object.hasOwn(listedCustomer, 'password'), false)

    const forbidden = await request(baseUrl, '/admin/stats', customerToken)
    assert.equal(forbidden.response.status, 403)
    const unauthorized = await request(baseUrl, '/admin/stats')
    assert.equal(unauthorized.response.status, 401)

    const roleUpdate = await request(
      baseUrl,
      `/admin/users/${fixture.customer._id}/role`,
      adminToken,
      { method: 'PATCH', body: JSON.stringify({ role: 'admin' }) },
    )
    assert.equal(roleUpdate.response.status, 200)
    assert.equal(roleUpdate.body.data.role, 'admin')
    assert.equal(Object.hasOwn(roleUpdate.body.data, 'password'), false)

    const invalidRole = await request(
      baseUrl,
      `/admin/users/${fixture.customer._id}/role`,
      adminToken,
      { method: 'PATCH', body: JSON.stringify({ role: 'owner' }) },
    )
    assert.equal(invalidRole.response.status, 400)

    const invalidDate = await request(
      baseUrl,
      '/admin/payments?tanggal=2026-02-30',
      adminToken,
    )
    assert.equal(invalidDate.response.status, 400)
    console.log('Semua pengujian endpoint admin berhasil.')
  } finally {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
      })
    }

    const cleanup = []
    if (fixture.successPayment) cleanup.push(Payment.deleteOne({ _id: fixture.successPayment._id }))
    if (fixture.failedPayment) cleanup.push(Payment.deleteOne({ _id: fixture.failedPayment._id }))
    if (fixture.oldPayment) cleanup.push(Payment.deleteOne({ _id: fixture.oldPayment._id }))
    if (fixture.paidOrder) cleanup.push(Order.deleteOne({ _id: fixture.paidOrder._id }))
    if (fixture.pendingOrder) cleanup.push(Order.deleteOne({ _id: fixture.pendingOrder._id }))
    if (fixture.oldOrder) cleanup.push(Order.deleteOne({ _id: fixture.oldOrder._id }))
    if (fixture.schedule) cleanup.push(Schedule.deleteOne({ _id: fixture.schedule._id }))
    if (fixture.studio) cleanup.push(Studio.deleteOne({ _id: fixture.studio._id }))
    if (fixture.cinema) cleanup.push(Cinema.deleteOne({ _id: fixture.cinema._id }))
    if (fixture.movie) cleanup.push(Movie.deleteOne({ _id: fixture.movie._id }))
    if (fixture.admin) cleanup.push(User.deleteOne({ _id: fixture.admin._id }))
    if (fixture.customer) cleanup.push(User.deleteOne({ _id: fixture.customer._id }))
    await Promise.all(cleanup)
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  }
}

main().catch((error) => {
  console.error('Pengujian endpoint admin gagal:', error)
  process.exitCode = 1
})
