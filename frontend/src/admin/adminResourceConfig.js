import { getMovies, createMovie, updateMovie, deleteMovie } from '../services/movieService'
import { getCinemas, createCinema, updateCinema, deleteCinema } from '../services/cinemaService'
import { getStudios, createStudio, updateStudio, deleteStudio } from '../services/studioService'
import { getSchedules, createSchedule, updateSchedule, deleteSchedule } from '../services/scheduleService'
import { getPromos, createPromo, updatePromo, deletePromo } from '../services/promoService'
import { getShowingDates } from '../data/schedules'
import { createMoviePosterPlaceholder } from '../data/movies'

const service = (list, create, update, remove) => ({ list, create, update, remove })
const optionsFrom = (items, label) => items.map((item) => ({ value: item.id, label: label(item) }))
const duplicateValue = (items, value, key, editingId) =>
  items.some((item) => item.id !== editingId && String(item[key]).toLowerCase() === value.toLowerCase())

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price || 0)

const promoTypes = [
  { value: 'discount', label: 'Potongan persentase' },
  { value: 'discount-amount', label: 'Potongan nominal' },
  { value: 'bundling', label: 'Bundling' },
  { value: 'buy-one-get-one', label: 'Buy 1 Get 1' },
  { value: 'buy-two-get-one', label: 'Buy 2 Get 1' },
]

export const adminResourceConfigs = {
  film: {
    title: 'Film',
    singular: 'film',
    description: 'Kelola katalog film yang tersedia di BIOSKOIN.',
    service: service(getMovies, createMovie, updateMovie, deleteMovie),
    searchFields: ['title', (movie) => movie.genre.join(' '), 'rating'],
    columns: [
      { key: 'title', label: 'Judul Film' },
      { key: 'genre', label: 'Genre', render: (movie) => movie.genre.join(', ') },
      { key: 'durationMinutes', label: 'Durasi', render: (movie) => `${movie.durationMinutes} menit` },
      { key: 'rating', label: 'Rating' },
    ],
    fields: () => [
      { name: 'title', label: 'Judul film', required: true },
      { name: 'genre', label: 'Genre (pisahkan dengan koma)', required: true, placeholder: 'Drama, Aksi' },
      { name: 'durationMinutes', label: 'Durasi (menit)', type: 'number', min: 1, required: true },
      { name: 'rating', label: 'Rating usia', required: true, placeholder: 'SU, 13+, 17+' },
      {
        name: 'posterUrl',
        label: 'Poster film (opsional)',
        type: 'image',
        clearable: true,
        helpText: 'JPG, PNG, atau WebP; maksimal 10 MB. Gambar dikompres otomatis.',
      },
      { name: 'synopsis', label: 'Sinopsis', type: 'textarea', required: true },
    ],
    toForm: (movie) => ({
      ...movie,
      genre: movie.genre.join(', '),
      durationMinutes: String(movie.durationMinutes),
    }),
    fromForm: (values) => ({
      ...values,
      title: values.title.trim(),
      genre: values.genre.split(',').map((genre) => genre.trim()).filter(Boolean),
      durationMinutes: Number(values.durationMinutes),
      posterUrl: values.posterUrl.trim() || createMoviePosterPlaceholder(values.title.trim()),
      synopsis: values.synopsis.trim(),
    }),
    validate: (values, rows, editingId) => {
      if (duplicateValue(rows, values.title.trim(), 'title', editingId)) throw new Error('Judul film sudah digunakan.')
      if (!values.genre.split(',').map((genre) => genre.trim()).filter(Boolean).length) throw new Error('Masukkan minimal satu genre.')
    },
    beforeDelete: async (movie) => {
      const schedules = await getSchedules({ movieId: movie.id })
      if (schedules.length) throw new Error('Film masih digunakan di jadwal. Hapus jadwal terkait terlebih dahulu.')
    },
  },
  bioskop: {
    title: 'Bioskop',
    singular: 'bioskop',
    description: 'Kelola lokasi dan alamat bioskop.',
    service: service(getCinemas, createCinema, updateCinema, deleteCinema),
    searchFields: ['name', 'city', 'address'],
    columns: [
      { key: 'name', label: 'Nama Bioskop' },
      { key: 'city', label: 'Kota' },
      { key: 'address', label: 'Alamat' },
    ],
    fields: () => [
      { name: 'name', label: 'Nama bioskop', required: true },
      { name: 'city', label: 'Kota', required: true },
      { name: 'address', label: 'Alamat lengkap', required: true },
    ],
    toForm: (cinema) => ({ ...cinema }),
    fromForm: (values) => Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()])),
    validate: (values, rows, editingId) => {
      if (duplicateValue(rows, values.name.trim(), 'name', editingId)) throw new Error('Nama bioskop sudah digunakan.')
    },
    beforeDelete: async (cinema) => {
      const [studios, schedules] = await Promise.all([
        getStudios(cinema.id),
        getSchedules({ cinemaId: cinema.id }),
      ])
      if (studios.length || schedules.length) throw new Error('Bioskop masih memiliki studio atau jadwal terkait.')
    },
  },
  studio: {
    title: 'Studio',
    singular: 'studio',
    description: 'Atur studio dan kapasitas tempat duduk per bioskop.',
    service: service(getStudios, createStudio, updateStudio, deleteStudio),
    loadReferences: async () => {
      const cinemas = await getCinemas()
      return { cinemas }
    },
    searchFields: ['name', 'type', (studio, refs) => refs.cinemas.find((cinema) => cinema.id === studio.cinemaId)?.name],
    columns: [
      { key: 'name', label: 'Studio' },
      { key: 'cinemaId', label: 'Bioskop', render: (studio, refs) => refs.cinemas.find((cinema) => cinema.id === studio.cinemaId)?.name || '—' },
      { key: 'type', label: 'Tipe' },
      { key: 'capacity', label: 'Kapasitas', render: (studio) => `${studio.rows} × ${studio.seatsPerRow} kursi` },
    ],
    fields: (refs) => [
      { name: 'cinemaId', label: 'Bioskop', type: 'select', required: true, options: optionsFrom(refs.cinemas || [], (cinema) => `${cinema.name} — ${cinema.city}`) },
      { name: 'name', label: 'Nama studio', required: true },
      { name: 'type', label: 'Tipe studio', type: 'select', required: true, options: [{ value: 'REGULAR', label: 'Regular' }, { value: 'PREMIUM', label: 'Premium' }, { value: 'IMAX', label: 'IMAX' }] },
      { name: 'rows', label: 'Jumlah baris', type: 'number', min: 1, required: true },
      { name: 'seatsPerRow', label: 'Kursi per baris', type: 'number', min: 1, required: true },
    ],
    toForm: (studio) => ({ ...studio, rows: String(studio.rows), seatsPerRow: String(studio.seatsPerRow) }),
    fromForm: (values) => ({ ...values, name: values.name.trim(), rows: Number(values.rows), seatsPerRow: Number(values.seatsPerRow) }),
    validate: (values, rows, editingId) => {
      if (rows.some((studio) => studio.id !== editingId && studio.cinemaId === values.cinemaId && studio.name.toLowerCase() === values.name.trim().toLowerCase())) {
        throw new Error('Nama studio sudah digunakan di bioskop tersebut.')
      }
    },
    beforeDelete: async (studio) => {
      const schedules = await getSchedules({ cinemaId: studio.cinemaId })
      if (schedules.some((schedule) => schedule.studioId === studio.id)) {
        throw new Error('Studio masih digunakan di jadwal. Hapus jadwal terkait terlebih dahulu.')
      }
    },
  },
  jadwal: {
    title: 'Jadwal',
    singular: 'jadwal',
    description: 'Atur film, lokasi, studio, waktu, dan harga tiket.',
    service: service(getSchedules, createSchedule, updateSchedule, deleteSchedule),
    loadReferences: async () => {
      const [movies, cinemas, studios] = await Promise.all([getMovies(), getCinemas(), getStudios()])
      return { movies, cinemas, studios }
    },
    searchFields: ['date', 'time', (schedule, refs) => refs.movies.find((movie) => movie.id === schedule.movieId)?.title],
    columns: [
      { key: 'date', label: 'Tanggal' },
      { key: 'time', label: 'Jam' },
      { key: 'movieId', label: 'Film', render: (schedule, refs) => refs.movies.find((movie) => movie.id === schedule.movieId)?.title || '—' },
      { key: 'cinemaId', label: 'Bioskop', render: (schedule, refs) => refs.cinemas.find((cinema) => cinema.id === schedule.cinemaId)?.name || '—' },
      { key: 'studioId', label: 'Studio', render: (schedule, refs) => refs.studios.find((studio) => studio.id === schedule.studioId)?.name || '—' },
      { key: 'price', label: 'Harga', render: (schedule) => formatPrice(schedule.price) },
    ],
    fields: (refs) => [
      { name: 'movieId', label: 'Film', type: 'select', required: true, options: optionsFrom(refs.movies || [], (movie) => movie.title) },
      { name: 'cinemaId', label: 'Bioskop', type: 'select', required: true, options: optionsFrom(refs.cinemas || [], (cinema) => cinema.name) },
      { name: 'studioId', label: 'Studio', type: 'select', required: true, options: (values) => optionsFrom((refs.studios || []).filter((studio) => !values.cinemaId || studio.cinemaId === values.cinemaId), (studio) => studio.name) },
      { name: 'date', label: 'Tanggal tayang', type: 'date', required: true },
      { name: 'time', label: 'Jam tayang', type: 'time', required: true },
      { name: 'price', label: 'Harga tiket (Rp)', type: 'number', min: 1, required: true },
    ],
    toForm: (schedule) => ({ ...schedule, price: String(schedule.price) }),
    fromForm: (values) => ({ ...values, price: Number(values.price) }),
    validate: (values, rows, editingId, refs) => {
      if (!getShowingDates().includes(values.date)) throw new Error('Tanggal jadwal harus hari ini sampai 4 hari ke depan.')
      const studio = refs.studios.find((item) => item.id === values.studioId)
      if (!studio || studio.cinemaId !== values.cinemaId) throw new Error('Studio tidak sesuai dengan bioskop yang dipilih.')
      if (!refs.movies.some((movie) => movie.id === values.movieId)) throw new Error('Film yang dipilih tidak ditemukan.')
      if (rows.some((row) => row.id !== editingId && row.studioId === values.studioId && row.date === values.date && row.time === values.time)) {
        throw new Error('Studio sudah memiliki jadwal pada tanggal dan jam tersebut.')
      }
    },
  },
  promo: {
    title: 'Promo',
    singular: 'promo',
    description: 'Kelola kode promo, jenis potongan, minimum kursi, dan masa berlaku.',
    service: service(getPromos, createPromo, updatePromo, deletePromo),
    searchFields: ['code', 'name', 'type', 'description'],
    columns: [
      { key: 'code', label: 'Kode' },
      { key: 'name', label: 'Nama Promo' },
      { key: 'type', label: 'Jenis', render: (promo) => promoTypes.find((type) => type.value === promo.type)?.label || promo.type },
      { key: 'value', label: 'Nilai', render: (promo) => promo.type === 'discount' ? `${promo.value}%` : formatPrice(promo.value) },
      { key: 'validity', label: 'Masa Berlaku', render: (promo) => `${promo.validFrom} — ${promo.validUntil}` },
    ],
    fields: () => [
      { name: 'code', label: 'Kode promo', required: true },
      { name: 'name', label: 'Nama promo', required: true },
      { name: 'type', label: 'Jenis promo', type: 'select', required: true, options: promoTypes },
      { name: 'value', label: 'Nilai (persen/Rp)', type: 'number', min: 1, required: true },
      { name: 'minSeats', label: 'Minimal kursi', type: 'number', min: 1, required: true },
      { name: 'validFrom', label: 'Berlaku mulai', type: 'date', required: true },
      { name: 'validUntil', label: 'Berlaku sampai', type: 'date', required: true },
      { name: 'description', label: 'Deskripsi', type: 'textarea', required: true },
    ],
    toForm: (promo) => ({ ...promo, value: String(promo.value), minSeats: String(promo.minSeats || 1) }),
    fromForm: (values) => ({ ...values, code: values.code.trim().toUpperCase(), name: values.name.trim(), value: Number(values.value), minSeats: Number(values.minSeats), description: values.description.trim() }),
    validate: (values, rows, editingId) => {
      if (duplicateValue(rows, values.code.trim(), 'code', editingId)) throw new Error('Kode promo sudah digunakan.')
      if (values.validUntil < values.validFrom) throw new Error('Tanggal akhir promo harus setelah tanggal mulai.')
      if (values.type === 'discount' && Number(values.value) > 100) throw new Error('Potongan persentase maksimal 100%.')
    },
  },
}
