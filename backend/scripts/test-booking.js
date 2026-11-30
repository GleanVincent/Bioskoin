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
import Point from '../src/models/Point.js'
import Promo from '../src/models/Promo.js'
import Schedule from '../src/models/Schedule.js'
import Seat from '../src/models/Seat.js'
import Studio from '../src/models/Studio.js'
import User from '../src/models/User.js'
import { orderPaymentWindowMs } from '../src/services/orderExpiration.js'
import {
  isBookingOpen,
  isWithinBookingWindow,
  validateSeatSelection,
} from '../src/utils/bookingRules.js'
import { calculatePromoDiscount } from '../src/utils/promo.js'

const report = (name) => console.log(`LULUS: ${name}`)
const promo = (tipe, nilai, minKursi = 1) => ({
  tipe,
  nilai,
  minKursi,
  aktif: true,
  berlakuDari: new Date('2026-01-01T00:00:00.000Z'),
  berlakuSampai: new Date('2027-12-31T23:59:59.999Z'),
})

const testPromoRules = () => {
  const now = new Date('2026-11-29T10:00:00.000Z')
  assert.equal(calculatePromoDiscount(promo('potongan_persen', 10), {
    subtotal: 100000,
    seatCount: 2,
    now,
  }), 10000)
  assert.equal(calculatePromoDiscount(promo('potongan_nominal', 15000), {
    subtotal: 10000,
    seatCount: 1,
    now,
  }), 10000)
  assert.equal(calculatePromoDiscount(promo('bundling', 25, 4), {
    subtotal: 200000,
    seatCount: 4,
    now,
  }), 50000)
  assert.equal(calculatePromoDiscount(promo('buy1get1', 0, 2), {
    subtotal: 100000,
    seatCount: 2,
    now,
  }), 50000)
  assert.equal(calculatePromoDiscount(promo('buy2get1', 0, 3), {
    subtotal: 150000,
    seatCount: 3,
    now,
  }), 50000)
  assert.throws(
    () => calculatePromoDiscount({ ...promo('potongan_persen', 10), aktif: false }, {
      subtotal: 100000,
      seatCount: 1,
      now,
    }),
    { statusCode: 400 },
  )
  assert.throws(
    () => calculatePromoDiscount(promo('buy1get1', 0, 2), {
      subtotal: 50000,
      seatCount: 1,
      now,
    }),
    { statusCode: 400 },
  )
  assert.throws(
    () => calculatePromoDiscount({
      ...promo('potongan_persen', 10),
      berlakuSampai: new Date('2026-11-28T23:59:59.999Z'),
    }, {
      subtotal: 100000,
      seatCount: 1,
      now,
    }),
    { statusCode: 400 },
  )
  report('perhitungan promo dan validasi masa berlaku/minimum kursi')
}

const testBookingRules = () => {
  const now = new Date('2026-11-29T10:00:00.000Z')
  assert.equal(isBookingOpen(new Date(now.getTime() + 10 * 60 * 1000), now), true)
  assert.equal(isBookingOpen(new Date(now.getTime() + 9 * 60 * 1000 + 59 * 1000), now), false)
  assert.equal(isBookingOpen(new Date(now.getTime() - 1), now), false)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  const fourthDay = new Date(today)
  fourthDay.setDate(fourthDay.getDate() + 4)
  const fifthDay = new Date(today)
  fifthDay.setDate(fifthDay.getDate() + 5)
  assert.equal(isWithinBookingWindow(today, now), true)
  assert.equal(isWithinBookingWindow(fourthDay, now), true)
  assert.equal(isWithinBookingWindow(fifthDay, now), false)

  const studio = { jumlahBaris: 2, jumlahKolom: 3 }
  assert.deepEqual(validateSeatSelection(['a1', 'B3'], studio), ['A1', 'B3'])
  assert.throws(() => validateSeatSelection(['A1', 'a1'], studio), { statusCode: 400 })
  assert.throws(() => validateSeatSelection(['C1'], studio), { statusCode: 400 })
  report('batas booking 10 menit dan validasi denah kursi')
}

const testConcurrentSeatBooking = async () => {
  let server
  const fixture = {}
  try {
    await connectDB()
    await Promise.all([Order.init(), Seat.init(), Point.init()])

    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    fixture.cinema = await Cinema.create({
      nama: `Uji Booking ${suffix}`,
      kota: 'Palembang',
      alamat: 'Alamat pengujian',
    })
    fixture.movie = await Movie.create({
      judul: `Film Uji Booking ${suffix}`,
      sinopsis: 'Film untuk pengujian kursi bersamaan.',
      genre: ['Drama'],
      durasiMenit: 90,
      rating: 7,
      status: 'tayang',
    })
    fixture.studio = await Studio.create({
      cinema: fixture.cinema._id,
      nama: `Studio Uji ${suffix}`,
      tipe: 'REGULAR',
      jumlahBaris: 1,
      jumlahKolom: 2,
    })
    const mulai = new Date(Date.now() + 2 * 60 * 60 * 1000)
    fixture.schedule = await Schedule.create({
      movie: fixture.movie._id,
      cinema: fixture.cinema._id,
      studio: fixture.studio._id,
      mulai,
      selesai: new Date(mulai.getTime() + 105 * 60 * 1000),
      harga: 50000,
    })
    fixture.seat = await Seat.create({
      schedule: fixture.schedule._id,
      kode: 'A1',
      status: 'tersedia',
    })
    fixture.user = await User.create({
      nama: `Pelanggan Uji ${suffix}`,
      email: `booking-${suffix}@example.com`,
      password: 'rahasia123',
      role: 'pelanggan',
      poin: 5000,
    })
    fixture.promo = await Promo.create({
      kode: `UJI${Date.now()}`,
      nama: 'Promo pengujian booking',
      tipe: 'potongan_persen',
      nilai: 10,
      minKursi: 1,
      berlakuDari: new Date(Date.now() - 60_000),
      berlakuSampai: new Date(Date.now() + 24 * 60 * 60 * 1000),
      aktif: true,
    })

    const token = jwt.sign(
      { id: fixture.user._id.toString() },
      config.jwtSecret,
      { expiresIn: '5m' },
    )
    server = app.listen(0, '127.0.0.1')
    await new Promise((resolve, reject) => {
      server.once('listening', resolve)
      server.once('error', reject)
    })

    const address = server.address()
    const baseUrl = `http://127.0.0.1:${address.port}/api`
    const request = (path, body, method = 'POST') => fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    const seatsResponse = await fetch(
      `${baseUrl}/schedules/${fixture.schedule._id}/seats`,
    )
    const seatsBody = await seatsResponse.json()
    assert.equal(seatsResponse.status, 200)
    assert.deepEqual(
      seatsBody.data.baris[0].kursi.map((seatItem) => seatItem.status),
      ['tersedia', 'tersedia'],
    )

    const quoteResponse = await request('/promos/validate', {
      scheduleId: fixture.schedule._id.toString(),
      kursi: ['A2'],
      kodePromo: fixture.promo.kode,
      gunakanPoin: 1000,
    })
    const quoteBody = await quoteResponse.json()
    assert.equal(quoteResponse.status, 200)
    assert.equal(quoteBody.data.discount, 5000)
    assert.equal(quoteBody.data.total, 44000)

    fixture.blockingOrder = await Order.create({
      user: fixture.user._id,
      schedule: fixture.schedule._id,
      kursi: ['A2'],
      hargaSatuan: 50000,
      subtotal: 50000,
      diskon: 0,
      poinDipakai: 0,
      total: 50000,
      status: 'menunggu_pembayaran',
      kodeTiket: `BKS-ROLLBACK-${suffix}`,
    })
    await Seat.create({
      schedule: fixture.schedule._id,
      kode: 'A2',
      status: 'dipesan',
      order: fixture.blockingOrder._id,
    })
    const rollbackResponse = await request('/orders', {
      scheduleId: fixture.schedule._id.toString(),
      kursi: ['A1', 'A2'],
    })
    const rollbackBody = await rollbackResponse.json()
    assert.equal(rollbackResponse.status, 409)
    assert.equal(rollbackBody.message, 'Kursi sudah dipesan')
    assert.equal(await Order.countDocuments({ schedule: fixture.schedule._id }), 1)
    assert.equal((await Seat.findOne({ schedule: fixture.schedule._id, kode: 'A1' })).status, 'tersedia')
    await Order.deleteOne({ _id: fixture.blockingOrder._id })
    await Seat.deleteOne({ schedule: fixture.schedule._id, kode: 'A2' })
    fixture.blockingOrder = null

    const createOrderBody = {
      scheduleId: fixture.schedule._id.toString(),
      kursi: ['A1'],
    }
    const responses = await Promise.all([
      request('/orders', createOrderBody),
      request('/orders', createOrderBody),
    ])
    const results = await Promise.all(responses.map(async (response) => ({
      status: response.status,
      body: await response.json(),
    })))

    assert.deepEqual(results.map((result) => result.status).sort(), [201, 409])
    assert.equal(
      results.find((result) => result.status === 409).body.message,
      'Kursi sudah dipesan',
    )
    assert.equal(await Order.countDocuments({ schedule: fixture.schedule._id }), 1)
    const winningOrder = results.find((result) => result.status === 201).body.data
    assert.equal(winningOrder.jadwal, undefined)

    const storedSeat = await Seat.findById(fixture.seat._id)
    assert.equal(storedSeat.status, 'dipesan')
    assert.equal(storedSeat.order.toString(), winningOrder.id)

    const paidWithPointsResponse = await request('/orders', {
      scheduleId: fixture.schedule._id.toString(),
      kursi: ['A2'],
      kodePromo: fixture.promo.kode,
      gunakanPoin: 1000,
    })
    const paidWithPointsBody = await paidWithPointsResponse.json()
    assert.equal(paidWithPointsResponse.status, 201)
    assert.equal(paidWithPointsBody.data.total, 44000)
    assert.equal((await User.findById(fixture.user._id)).poin, 5000)
    const storedSecondSeat = await Seat.findOne({
      schedule: fixture.schedule._id,
      kode: 'A2',
    })
    assert.equal(storedSecondSeat.status, 'dipesan')
    assert.equal(await Point.countDocuments({
      user: fixture.user._id,
      order: paidWithPointsBody.data.id,
    }), 0)

    const detailResponse = await fetch(`${baseUrl}/orders/${winningOrder.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const detailBody = await detailResponse.json()
    assert.equal(detailResponse.status, 200)
    assert.equal(detailBody.data.jadwal.film, fixture.movie.judul)

    const historyResponse = await fetch(`${baseUrl}/orders/me?status=menunggu_pembayaran`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const historyBody = await historyResponse.json()
    assert.equal(historyResponse.status, 200)
    assert.equal(historyBody.data.length, 2)

    const payResponse = await request(
      `/orders/${paidWithPointsBody.data.id}/pay`,
      { metode: 'QRIS_SIMULASI' },
    )
    const payBody = await payResponse.json()
    assert.equal(payResponse.status, 200)
    assert.equal(payBody.data.payment.jumlah, 44000)
    assert.equal(payBody.data.order.status, 'dibayar')
    assert.equal((await User.findById(fixture.user._id)).poin, 4000)
    assert.equal(await Payment.countDocuments({ order: paidWithPointsBody.data.id }), 1)
    assert.equal(await Point.countDocuments({
      user: fixture.user._id,
      order: paidWithPointsBody.data.id,
      tipe: 'keluar',
    }), 1)

    const repeatedPayment = await request(
      `/orders/${paidWithPointsBody.data.id}/pay`,
      { metode: 'QRIS_SIMULASI' },
    )
    assert.equal(repeatedPayment.status, 409)
    assert.equal(await Payment.countDocuments({ order: paidWithPointsBody.data.id }), 1)

    const pointsResponse = await fetch(`${baseUrl}/points/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    const pointsBody = await pointsResponse.json()
    assert.equal(pointsResponse.status, 200)
    assert.equal(pointsBody.data.saldo, 4000)
    assert.equal(pointsBody.data.riwayat.length, 1)

    await Schedule.updateOne(
      { _id: fixture.schedule._id },
      { $set: { mulai: new Date(Date.now() - 1000) } },
    )
    const lateCancellation = await request(
      `/orders/${paidWithPointsBody.data.id}/cancel`,
      {},
      'PATCH',
    )
    assert.equal(lateCancellation.status, 400)
    await Schedule.updateOne(
      { _id: fixture.schedule._id },
      { $set: { mulai: new Date(Date.now() + 2 * 60 * 60 * 1000) } },
    )

    const cancelResponse = await request(
      `/orders/${paidWithPointsBody.data.id}/cancel`,
      {},
      'PATCH',
    )
    const cancelBody = await cancelResponse.json()
    assert.equal(cancelResponse.status, 200)
    assert.equal(cancelBody.data.order.status, 'dibatalkan')
    assert.equal(cancelBody.data.poinRefund, 22000)
    assert.equal((await User.findById(fixture.user._id)).poin, 26000)
    assert.equal(await Point.countDocuments({
      user: fixture.user._id,
      order: paidWithPointsBody.data.id,
      tipe: 'masuk',
    }), 1)

    const repeatedCancellation = await request(
      `/orders/${paidWithPointsBody.data.id}/cancel`,
      {},
      'PATCH',
    )
    assert.equal(repeatedCancellation.status, 409)
    assert.equal((await User.findById(fixture.user._id)).poin, 26000)

    const heldLayoutResponse = await fetch(
      `${baseUrl}/schedules/${fixture.schedule._id}/seats`,
    )
    const heldLayout = await heldLayoutResponse.json()
    assert.deepEqual(
      heldLayout.data.baris[0].kursi.map((seatItem) => seatItem.status),
      ['terisi', 'tersedia'],
    )

    const concurrentOrderResponse = await request('/orders', {
      scheduleId: fixture.schedule._id.toString(),
      kursi: ['A2'],
      gunakanPoin: 1000,
    })
    const concurrentOrderBody = await concurrentOrderResponse.json()
    assert.equal(concurrentOrderResponse.status, 201)
    const concurrentOrderId = concurrentOrderBody.data.id
    const concurrentPayments = await Promise.all([
      request(`/orders/${concurrentOrderId}/pay`, { metode: 'QRIS_SIMULASI' }),
      request(`/orders/${concurrentOrderId}/pay`, { metode: 'QRIS_SIMULASI' }),
    ])
    const concurrentPaymentResults = await Promise.all(
      concurrentPayments.map(async (response) => ({
        status: response.status,
        body: await response.json(),
      })),
    )
    assert.deepEqual(
      concurrentPaymentResults.map((result) => result.status).sort(),
      [200, 409],
    )
    assert.equal(await Payment.countDocuments({ order: concurrentOrderId }), 1)
    assert.equal(await Point.countDocuments({
      user: fixture.user._id,
      order: concurrentOrderId,
      tipe: 'keluar',
    }), 1)
    assert.equal((await User.findById(fixture.user._id)).poin, 25000)

    const staleCreatedAt = new Date(Date.now() - orderPaymentWindowMs - 1000)
    await Order.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(winningOrder.id) },
      { $set: { createdAt: staleCreatedAt } },
    )
    assert.equal(
      (await Order.findById(winningOrder.id)).createdAt.getTime(),
      staleCreatedAt.getTime(),
    )
    const ordersAfterExpiry = await fetch(`${baseUrl}/orders/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    assert.equal(ordersAfterExpiry.status, 200)
    const expiredOrder = await Order.findById(winningOrder.id)
    assert.equal(expiredOrder.status, 'kedaluwarsa')
    assert.equal(
      (await Seat.findOne({ schedule: fixture.schedule._id, kode: 'A1' })).status,
      'tersedia',
    )
    const expiredPayment = await request(
      `/orders/${winningOrder.id}/pay`,
      { metode: 'QRIS_SIMULASI' },
    )
    assert.equal(expiredPayment.status, 409)
    assert.equal(await Payment.countDocuments({ order: winningOrder.id }), 0)
    report('denah, promo, rollback, pembayaran bersamaan, pembatalan, poin, dan kedaluwarsa')
    report('dua permintaan bersamaan hanya membuat satu pesanan untuk kursi yang sama')
  } finally {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
      })
    }

    const cleanup = []
    if (fixture.user) {
      cleanup.push(Payment.deleteMany({ user: fixture.user._id }))
      cleanup.push(Point.deleteMany({ user: fixture.user._id }))
      cleanup.push(User.deleteOne({ _id: fixture.user._id }))
    }
    if (fixture.schedule) {
      cleanup.push(Order.deleteMany({ schedule: fixture.schedule._id }))
      cleanup.push(Seat.deleteMany({ schedule: fixture.schedule._id }))
      cleanup.push(Schedule.deleteOne({ _id: fixture.schedule._id }))
    }
    if (fixture.promo) cleanup.push(Promo.deleteOne({ _id: fixture.promo._id }))
    if (fixture.studio) cleanup.push(Studio.deleteOne({ _id: fixture.studio._id }))
    if (fixture.movie) cleanup.push(Movie.deleteOne({ _id: fixture.movie._id }))
    if (fixture.cinema) cleanup.push(Cinema.deleteOne({ _id: fixture.cinema._id }))
    await Promise.all(cleanup)
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
  }
}

const main = async () => {
  testPromoRules()
  testBookingRules()
  await testConcurrentSeatBooking()
  console.log('Semua pengujian booking berhasil.')
}

main().catch((error) => {
  console.error('Pengujian booking gagal:', error)
  process.exitCode = 1
})
