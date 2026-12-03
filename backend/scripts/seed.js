import mongoose from 'mongoose'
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

const reset = process.argv.includes('--reset')
const models = [
  ['users', User],
  ['movies', Movie],
  ['cinemas', Cinema],
  ['studios', Studio],
  ['schedules', Schedule],
  ['seats', Seat],
  ['orders', Order],
  ['payments', Payment],
  ['promos', Promo],
  ['points', Point],
]
const legacyCollections = ['bookedseats', 'pointhistories']

const upsert = async (model, filter, data) =>
  model.findOneAndUpdate(filter, { $setOnInsert: data }, {
    upsert: true,
    new: true,
    runValidators: true,
    setDefaultsOnInsert: true,
    timestamps: false,
  })

const dropLegacyCollections = async () => {
  for (const name of legacyCollections) {
    const exists = await mongoose.connection.db.listCollections({ name }).hasNext()
    if (exists) await mongoose.connection.db.dropCollection(name)
  }
}

const migrateLegacyData = async () => {
  const db = mongoose.connection.db
  const schedules = db.collection('schedules')
  const cursor = schedules.find({
    $or: [
      { studio: { $type: 'object' } },
      { studio: { $type: 'objectId' } },
    ],
  })

  for await (const schedule of cursor) {
    const embeddedStudio = schedule.studio
    let studio

    if (embeddedStudio instanceof mongoose.Types.ObjectId) {
      studio = await Studio.findById(embeddedStudio)
      if (!studio) {
        const legacyStudio = await db.collection('studios').findOne({ _id: embeddedStudio })
        if (legacyStudio) {
          studio = await upsert(
            Studio,
            { cinema: schedule.cinema, nama: legacyStudio.nama },
            {
              cinema: schedule.cinema,
              nama: legacyStudio.nama,
              tipe: legacyStudio.tipe || 'REGULAR',
              jumlahBaris: legacyStudio.jumlahBaris || 8,
              jumlahKolom: legacyStudio.jumlahKolom || 10,
            },
          )
        }
      } else {
        await Studio.updateOne(
          { _id: studio._id },
          {
            $set: {
              tipe: studio.tipe || 'REGULAR',
              jumlahBaris: studio.jumlahBaris || 8,
              jumlahKolom: studio.jumlahKolom || 10,
            },
          },
        )
      }
    } else if (embeddedStudio?.nama) {
      studio = await Studio.findOneAndUpdate(
        {
          cinema: schedule.cinema,
          nama: embeddedStudio.nama,
        },
        {
          $set: {
            tipe: embeddedStudio.tipe || 'REGULAR',
            jumlahBaris: embeddedStudio.jumlahBaris || 8,
            jumlahKolom: embeddedStudio.jumlahKolom || 10,
          },
          $setOnInsert: { cinema: schedule.cinema, nama: embeddedStudio.nama },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      )
    }

    if (studio) {
      await schedules.updateOne({ _id: schedule._id }, { $set: { studio: studio._id } })
    }
  }

  const legacySeatsExist = await db.listCollections({ name: 'bookedseats' }).hasNext()
  if (legacySeatsExist) {
    const operations = []
    for await (const bookedSeat of db.collection('bookedseats').find({})) {
      operations.push({
        updateOne: {
          filter: { schedule: bookedSeat.schedule, kode: bookedSeat.kursi },
          update: {
            $setOnInsert: {
              schedule: bookedSeat.schedule,
              kode: bookedSeat.kursi,
              status: 'dipesan',
              order: bookedSeat.order,
            },
          },
          upsert: true,
        },
      })
    }
    if (operations.length > 0) await Seat.bulkWrite(operations, { ordered: false })
  }

  const legacyPointsExist = await db.listCollections({ name: 'pointhistories' }).hasNext()
  if (legacyPointsExist) {
    const operations = []
    for await (const history of db.collection('pointhistories').find({})) {
      operations.push({
        updateOne: {
          filter: { _id: history._id },
          update: {
            $setOnInsert: {
              user: history.user,
              tipe: history.tipe,
              jumlah: history.jumlah,
              keterangan: history.keterangan,
              order: history.order,
              createdAt: history.createdAt,
              updatedAt: history.updatedAt,
            },
          },
          upsert: true,
        },
      })
    }
    if (operations.length > 0) await Point.bulkWrite(operations, { ordered: false })
  }
}

const seed = async () => {
  await connectDB()
  await Promise.all(models.map(([, model]) => model.init()))

  if (reset) {
    for (const [, model] of models) {
      await model.deleteMany({})
    }
    await dropLegacyCollections()
    console.log('Data lama pada koleksi BIOSKOIN berhasil dihapus (--reset)')
  } else {
    await migrateLegacyData()
    console.log('Data dari koleksi lama dipertahankan dan disalin ke skema baru')
  }

  const now = new Date()
  const users = [
    {
      nama: 'Admin BIOSKOIN',
      email: 'admin@mail.com',
      password: '$2b$10$NvG90VTikYCzAg21zoLcr.t4uQuyxfqFaksEN4diJ86Y.HQ7uWqZK',
      role: 'admin',
      poin: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      nama: 'Pelanggan Demo',
      email: 'pelanggan@mail.com',
      password: '$2b$10$bdfLJrj5rANfKHBaTk4iheYmr9o/NPmEgtVkSZ00RHVGL8mlM0MtW',
      role: 'pelanggan',
      poin: 0,
      createdAt: now,
      updatedAt: now,
    },
  ]

  for (const user of users) {
    await upsert(User, { email: user.email }, user)
  }

  const movieSeed = [
    [
      'Avatar: Fire and Ash',
      'Jake dan Neytiri menghadapi konflik baru yang mengancam keluarga mereka di Pandora.',
      ['Drama', 'Romantis'],
      197,
      8.4,
      '/images/Avatar_Fire_and_Ash.jpeg',
    ],
    [
      'Home Alone',
      'Seorang anak laki-laki secara tidak sengaja tertinggal oleh keluarganya saat liburan Natal dan harus melindungi rumahnya dari dua pencuri.',
      ['Family', 'Comedy'],
      103,
      8.0,
      '/images/home-alone.jpg',
    ],
    [
      'Zootopia',
      'Seorang detektif mengejar jejak yang menghubungkan masa lalu dengan malam ini.',
      ['Drama', 'Petualangan'],
      108,
      8.2,
      '/images/zootopia-2.jpg',
    ],
    [
      '500-day',
      'Seorang anak dan kakeknya memulai perjalanan untuk menemukan rumah lama mereka.',
      ['Drama', 'Keluarga'],
      110,
      7.9,
      '/images/500-day.jpg',
    ],
    [
      'Operasi Merdeka',
      'Sebuah tim penyelamat berpacu dengan waktu di tengah krisis kota.',
      ['Aksi', 'Thriller'],
      126,
      7.8,
      '',
    ],
    [
      'Hutan Ajaib',
      'Dua saudara menemukan dunia tersembunyi di balik hutan dekat rumah.',
      ['Fantasi', 'Petualangan'],
      101,
      7.5,
      '',
    ],
    [
      'Tawa Tengah Malam',
      'Pertemuan tak terduga mengubah rencana hidup seorang komika pemula.',
      ['Komedi', 'Romantis'],
      98,
      7.2,
      '',
    ],
    [
      'Jejak Nusantara',
      'Perjalanan lintas pulau mengungkap kisah alam dan budaya Indonesia.',
      ['Dokumenter', 'Petualangan'],
      115,
      8.1,
      '',
    ],
  ].map(([judul, sinopsis, genre, durasiMenit, rating, posterUrl]) => ({
    judul,
    sinopsis,
    genre,
    durasiMenit,
    rating,
    posterUrl,
    status: 'tayang',
    createdAt: now,
    updatedAt: now,
  }))

  const movies = []
  for (const movie of movieSeed) {
    movies.push(await upsert(Movie, { judul: movie.judul }, movie))
  }

  const cinemaSeed = [
    { nama: 'BIOSKOIN Palembang Square', kota: 'Palembang', alamat: 'Jl. Angkatan 45 No. 1' },
    { nama: 'BIOSKOIN Ilir Mall', kota: 'Palembang', alamat: 'Jl. Rajawali No. 10' },
    { nama: 'BIOSKOIN Jakabaring', kota: 'Palembang', alamat: 'Jl. Gubernur H. Bastari No. 5' },
  ]

  const cinemas = []
  for (const cinema of cinemaSeed) {
    cinemas.push(await upsert(Cinema, { nama: cinema.nama }, cinema))
  }

  const studios = []
  for (const cinema of cinemas) {
    for (let studioNumber = 1; studioNumber <= 2; studioNumber += 1) {
      studios.push(
        await upsert(
          Studio,
          { cinema: cinema._id, nama: `Studio ${studioNumber}` },
          {
            cinema: cinema._id,
            nama: `Studio ${studioNumber}`,
            tipe: 'REGULAR',
            jumlahBaris: 8,
            jumlahKolom: 10,
          },
        ),
      )
    }
  }

  const jamTayang = [
    [11, 30],
    [15, 30],
    [19, 30],
  ]
  const scheduleRows = []

  for (let hari = 0; hari < 5; hari += 1) {
    for (let studioIndex = 0; studioIndex < 6; studioIndex += 1) {
      const studio = studios[studioIndex]
      const cinema = cinemas[Math.floor(studioIndex / 2)]

      for (let jamIndex = 0; jamIndex < jamTayang.length; jamIndex += 1) {
        const [hour, minute] = jamTayang[jamIndex]
        const movieIndex = (hari + studioIndex + jamIndex) % movies.length
        const mulai = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + hari,
          hour,
          minute,
        )
        const selesai = new Date(
          mulai.getTime() + (movieSeed[movieIndex].durasiMenit + 15) * 60_000,
        )
        const schedule = await upsert(
          Schedule,
          { studio: studio._id, mulai },
          {
            movie: movies[movieIndex]._id,
            cinema: cinema._id,
            studio: studio._id,
            mulai,
            selesai,
            harga: hour >= 19 ? 50000 : 40000,
            createdAt: now,
            updatedAt: now,
          },
        )
        scheduleRows.push({ schedule, studio })
      }
    }
  }

  const seatOperations = scheduleRows.flatMap(({ schedule, studio }) =>
    Array.from({ length: studio.jumlahBaris * studio.jumlahKolom }, (_, index) => {
      const row = String.fromCharCode(65 + Math.floor(index / studio.jumlahKolom))
      const column = (index % studio.jumlahKolom) + 1
      const kode = `${row}${column}`

      return {
        updateOne: {
          filter: { schedule: schedule._id, kode },
          update: {
            $setOnInsert: { schedule: schedule._id, kode, status: 'tersedia' },
          },
          upsert: true,
        },
      }
    }),
  )

  for (let offset = 0; offset < seatOperations.length; offset += 1000) {
    await Seat.bulkWrite(seatOperations.slice(offset, offset + 1000), { ordered: false })
  }

  const akhirPromo = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
  const promoSeed = [
    { kode: 'HEMAT10', nama: 'Diskon 10%', tipe: 'potongan_persen', nilai: 10, minKursi: 1 },
    { kode: 'POTONG15K', nama: 'Potongan Rp15.000', tipe: 'potongan_nominal', nilai: 15000, minKursi: 2 },
    { kode: 'BUNDLING25', nama: 'Bundling 4 Tiket Diskon 25%', tipe: 'bundling', nilai: 25, minKursi: 4 },
    { kode: 'B1G1', nama: 'Beli 1 Gratis 1', tipe: 'buy1get1', nilai: 0, minKursi: 2 },
    { kode: 'B2G1', nama: 'Beli 2 Gratis 1', tipe: 'buy2get1', nilai: 0, minKursi: 3 },
  ]

  for (const promo of promoSeed) {
    await upsert(
      Promo,
      { kode: promo.kode },
      {
        ...promo,
        berlakuDari: now,
        berlakuSampai: akhirPromo,
        aktif: true,
      },
    )
  }

  const counts = []
  for (const [collection, model] of models) {
    counts.push({ koleksi: collection, dokumen: await model.countDocuments() })
  }

  console.table(counts)
}

seed()
  .catch((error) => {
    console.error('Gagal mengisi data awal:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
