import { config } from '../../backend/src/config/env.js'
import Payment from '../../backend/src/models/Payment.js'
import Point from '../../backend/src/models/Point.js'
import Seat from '../../backend/src/models/Seat.js'
import Order from '../../backend/src/models/Order.js'
import User from '../../backend/src/models/User.js'
import Movie from '../../backend/src/models/Movie.js'
import Cinema from '../../backend/src/models/Cinema.js'
import Studio from '../../backend/src/models/Studio.js'
import Schedule from '../../backend/src/models/Schedule.js'
import Promo from '../../backend/src/models/Promo.js'

const modes = process.argv.slice(2)
const mode = modes[0] || '--dry-run'

if (modes.length > 1 || !['--dry-run', '--execute'].includes(mode)) {
  throw new Error('Gunakan tanpa argumen, --dry-run, atau --execute')
}

const mongoose = Payment.base
const models = { users: User, movies: Movie, cinemas: Cinema, studios: Studio, schedules: Schedule, seats: Seat, orders: Order, payments: Payment, points: Point, promos: Promo }
const database = mongoose.connection
const db = () => database.db
const collection = (model) => model.collection.name
const emptyResult = () => ({ groups: 0, extraDocuments: 0 })

const findIds = async (name, pipeline) => {
  const rows = await db().collection(name).aggregate([...pipeline, { $project: { _id: 1 } }]).toArray()
  return rows.map(({ _id }) => _id)
}

const countWithPipeline = async (name, pipeline) => {
  const rows = await db().collection(name).aggregate([...pipeline, { $count: 'count' }]).toArray()
  return rows[0]?.count || 0
}

const duplicateSummary = async (name, key, match) => {
  const rows = await db().collection(name).aggregate([
    { $match: match },
    { $group: { _id: key, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    {
      $group: {
        _id: null,
        groups: { $sum: 1 },
        extraDocuments: { $sum: { $subtract: ['$count', 1] } },
      },
    },
  ]).toArray()
  return rows[0] ? { groups: rows[0].groups, extraDocuments: rows[0].extraDocuments } : emptyResult()
}

const normalized = (field) => ({ $toLower: { $trim: { input: `$${field}` } } })

const findPaymentOrphans = () => findIds(collection(Payment), [
  { $lookup: { from: collection(Order), localField: 'order', foreignField: '_id', as: '_order' } },
  { $lookup: { from: collection(User), localField: 'user', foreignField: '_id', as: '_user' } },
  { $match: { $or: [{ _order: { $size: 0 } }, { _user: { $size: 0 } }] } },
])

const findPointOrphans = () => findIds(collection(Point), [
  { $lookup: { from: collection(Order), localField: 'order', foreignField: '_id', as: '_order' } },
  { $lookup: { from: collection(User), localField: 'user', foreignField: '_id', as: '_user' } },
  {
    $match: {
      $or: [
        { _user: { $size: 0 } },
        { $and: [{ order: { $exists: true, $ne: null } }, { _order: { $size: 0 } }] },
      ],
    },
  },
])

const findOrphanSeats = () => findIds(collection(Seat), [
  { $lookup: { from: collection(Schedule), localField: 'schedule', foreignField: '_id', as: '_schedule' } },
  { $match: { _schedule: { $size: 0 } } },
])

const findSeatsToRelease = (cutoff) => findIds(collection(Seat), [
  { $match: { status: 'dipesan' } },
  { $lookup: { from: collection(Order), localField: 'order', foreignField: '_id', as: '_order' } },
  { $lookup: { from: collection(Schedule), localField: 'schedule', foreignField: '_id', as: '_schedule' } },
  { $match: { _schedule: { $size: 1 } } },
  {
    $match: {
      $or: [
        { _order: { $size: 0 } },
        { '_order.0.status': { $in: ['dibatalkan', 'kedaluwarsa'] } },
        { '_order.0.status': 'menunggu_pembayaran', '_order.0.createdAt': { $lte: cutoff } },
      ],
    },
  },
])

const findOrphanOrders = () => findIds(collection(Order), [
  { $lookup: { from: collection(User), localField: 'user', foreignField: '_id', as: '_user' } },
  { $lookup: { from: collection(Schedule), localField: 'schedule', foreignField: '_id', as: '_schedule' } },
  { $match: { $or: [{ _user: { $size: 0 } }, { _schedule: { $size: 0 } }] } },
])

const findOrphanStudios = () => findIds(collection(Studio), [
  { $lookup: { from: collection(Cinema), localField: 'cinema', foreignField: '_id', as: '_cinema' } },
  { $match: { _cinema: { $size: 0 } } },
])

const findOrphanSchedules = () => findIds(collection(Schedule), [
  { $lookup: { from: collection(Movie), localField: 'movie', foreignField: '_id', as: '_movie' } },
  { $lookup: { from: collection(Cinema), localField: 'cinema', foreignField: '_id', as: '_cinema' } },
  { $lookup: { from: collection(Studio), localField: 'studio', foreignField: '_id', as: '_studio' } },
  { $match: { $or: [{ _movie: { $size: 0 } }, { _cinema: { $size: 0 } }, { _studio: { $size: 0 } }] } },
])

const validateCollections = async () => {
  const result = {}

  for (const [name, model] of Object.entries(models)) {
    let invalidDocuments = 0
    let unknownFieldDocuments = 0
    const knownFields = new Set(Object.keys(model.schema.paths))

    for await (const raw of db().collection(collection(model)).find({}).batchSize(250)) {
      if (Object.keys(raw).some((key) => key !== '_id' && !knownFields.has(key))) {
        unknownFieldDocuments += 1
      }

      try {
        await new model(raw).validate()
      } catch (error) {
        if (error.name !== 'ValidationError') throw error
        invalidDocuments += 1
      }
    }

    result[name] = { invalidDocuments, unknownFieldDocuments }
  }

  return result
}

const audit = async (now) => {
  const cutoff = new Date(now.getTime() - 15 * 60 * 1000)
  const [
    paymentOrphans,
    pointOrphans,
    orphanSeats,
    seatsToRelease,
    orphanOrders,
    orphanStudios,
    orphanSchedules,
    overdueOrders,
    emailDuplicates,
    promoDuplicates,
    cinemaDuplicates,
    movieDuplicates,
    studioDuplicates,
    scheduleDuplicates,
    paymentDuplicates,
    pointDuplicates,
    inactiveMovies,
    expiredPromos,
    oldSchedules,
    legacyBookedseats,
    schemas,
  ] = await Promise.all([
    findPaymentOrphans(),
    findPointOrphans(),
    findOrphanSeats(),
    findSeatsToRelease(cutoff),
    findOrphanOrders(),
    findOrphanStudios(),
    findOrphanSchedules(),
    db().collection(collection(Order)).find({ status: 'menunggu_pembayaran', createdAt: { $lte: cutoff } }).project({ _id: 1 }).toArray(),
    duplicateSummary(collection(User), normalized('email'), { email: { $type: 'string' } }),
    duplicateSummary(collection(Promo), normalized('kode'), { kode: { $type: 'string' } }),
    duplicateSummary(collection(Cinema), normalized('nama'), { nama: { $type: 'string' } }),
    duplicateSummary(collection(Movie), normalized('judul'), { judul: { $type: 'string' } }),
    duplicateSummary(collection(Studio), { cinema: '$cinema', nama: normalized('nama') }, { cinema: { $exists: true }, nama: { $type: 'string' } }),
    duplicateSummary(collection(Schedule), { studio: '$studio', mulai: '$mulai' }, { studio: { $exists: true }, mulai: { $type: 'date' } }),
    duplicateSummary(collection(Payment), '$order', { order: { $exists: true, $ne: null } }),
    duplicateSummary(collection(Point), { order: '$order', tipe: '$tipe' }, { order: { $exists: true, $ne: null } }),
    countWithPipeline(collection(Movie), [
      { $match: { status: 'nonaktif' } },
      { $lookup: { from: collection(Schedule), localField: '_id', foreignField: 'movie', as: '_schedules' } },
      { $match: { _schedules: { $size: 0 } } },
    ]),
    countWithPipeline(collection(Promo), [
      { $match: { berlakuSampai: { $lt: now } } },
      { $lookup: { from: collection(Order), localField: 'kode', foreignField: 'kodePromo', as: '_orders' } },
      { $match: { _orders: { $size: 0 } } },
    ]),
    countWithPipeline(collection(Schedule), [
      { $match: { mulai: { $lt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } } },
      { $lookup: { from: collection(Order), localField: '_id', foreignField: 'schedule', as: '_orders' } },
      { $match: { _orders: { $size: 0 } } },
    ]),
    db().listCollections({ name: 'bookedseats' }).hasNext()
      .then((exists) => exists ? db().collection('bookedseats').countDocuments() : 0),
    validateCollections(),
  ])

  return {
    candidates: {
      paymentOrphans,
      pointOrphans,
      orphanSeats,
      seatsToRelease,
      overdueOrderIds: overdueOrders.map(({ _id }) => _id),
    },
    findings: {
      orphanReferences: {
        payments: paymentOrphans.length,
        points: pointOrphans.length,
        seats: orphanSeats.length,
        orders: orphanOrders.length,
        studios: orphanStudios.length,
        schedules: orphanSchedules.length,
      },
      pendingOrdersPast15Minutes: overdueOrders.length,
      bookedSeatsToRelease: seatsToRelease.length,
      duplicateGroups: {
        userEmail: emailDuplicates.groups,
        promoCode: promoDuplicates.groups,
        cinemaName: cinemaDuplicates.groups,
        movieTitle: movieDuplicates.groups,
        studioNameWithinCinema: studioDuplicates.groups,
        scheduleStudioStart: scheduleDuplicates.groups,
        paymentsPerOrder: paymentDuplicates.groups,
        pointsPerOrderAndType: pointDuplicates.groups,
      },
      unusedRecords: {
        inactiveMoviesWithoutSchedule: inactiveMovies,
        expiredPromosWithoutOrders: expiredPromos,
        schedulesOlderThan7DaysWithoutOrders: oldSchedules,
        legacyBookedseatsDocuments: legacyBookedseats,
      },
      schemaValidation: schemas,
    },
  }
}

const now = new Date()

try {
  await mongoose.connect(config.mongoUri)

  const isLocalDatabase = ['localhost', '127.0.0.1', '::1'].includes(database.host)
  if (mode === '--execute' && (!isLocalDatabase || config.nodeEnv === 'production')) {
    throw new Error('--execute hanya diizinkan untuk MongoDB lokal dan NODE_ENV non-production')
  }

  const before = await audit(now)
  const deletedByCollection = { payments: 0, points: 0, seats: 0 }
  const updatedByCollection = { orders: 0, seats: 0 }

  if (mode === '--execute') {
    const cutoff = new Date(now.getTime() - 15 * 60 * 1000)
    if (before.candidates.overdueOrderIds.length > 0) {
      const expired = await Order.updateMany(
        {
          _id: { $in: before.candidates.overdueOrderIds },
          status: 'menunggu_pembayaran',
          createdAt: { $lte: cutoff },
        },
        { $set: { status: 'kedaluwarsa' } },
      )
      updatedByCollection.orders = expired.modifiedCount
    }

    const seatsToRelease = await findSeatsToRelease(cutoff)
    if (seatsToRelease.length > 0) {
      const released = await Seat.updateMany(
        { _id: { $in: seatsToRelease }, status: 'dipesan' },
        { $set: { status: 'tersedia' }, $unset: { order: 1 } },
      )
      updatedByCollection.seats = released.modifiedCount
    }

    for (const [name, ids] of [
      [collection(Payment), before.candidates.paymentOrphans],
      [collection(Point), before.candidates.pointOrphans],
      [collection(Seat), before.candidates.orphanSeats],
    ]) {
      if (ids.length === 0) continue
      const result = await db().collection(name).deleteMany({ _id: { $in: ids } })
      deletedByCollection[name] = result.deletedCount
    }
  }

  const after = mode === '--execute' ? await audit(new Date()) : before
  const output = {
    mode,
    database: database.name,
    plannedDeletionByCollection: {
      payments: before.candidates.paymentOrphans.length,
      points: before.candidates.pointOrphans.length,
      seats: before.candidates.orphanSeats.length,
    },
    plannedUpdatesByCollection: {
      orders: before.candidates.overdueOrderIds.length,
      seats: before.candidates.seatsToRelease.length,
    },
    deletedByCollection,
    updatedByCollection,
    auditBefore: before.findings,
    auditAfter: after.findings,
  }

  console.log(JSON.stringify(output, null, 2))
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect()
}
