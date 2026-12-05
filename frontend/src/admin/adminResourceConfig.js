import { createMoviePosterPlaceholder } from '../utils/posterPlaceholder'
import { USE_MOCK } from '../services/api'
import {
  createCinema,
  createMovie,
  createPromo,
  createSchedule,
  createStudio,
  deleteCinema,
  deleteMovie,
  deletePromo,
  deleteSchedule,
  deleteStudio,
  getCinemas,
  getMovies,
  getPromos,
  getSchedules,
  getStudios,
  updateCinema,
  updateMovie,
  updatePromo,
  updateSchedule,
  updateStudio,
} from '../services/catalogService'
import { getShowingDates, isMovieCurrentlyShowing } from '../utils/bookingRules'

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
    searchFields: ['title', (movie) => movie.genre.join(' '), 'rating', 'status'],
    columns: [
      { key: 'title', label: 'Judul Film' },
      { key: 'genre', label: 'Genre', render: (movie) => movie.genre.join(', ') },
      { key: 'durationMinutes', label: 'Durasi', render: (movie) => `${movie.durationMinutes} menit` },
      { key: 'rating', label: 'Rating', render: (movie) => (typeof movie.rating === 'number' ? `★ ${movie.rating}` : movie.rating) },
      { key: 'showUntil', label: 'Tayang Sampai', render: (movie) => movie.showUntil || 'Tanpa batas' },
      ...(USE_MOCK ? [] : [{
        key: 'status',
        label: 'Status',
        render: (movie) => (
          movie.status === 'nonaktif'
            ? 'Nonaktif'
            : isMovieCurrentlyShowing(movie)
              ? 'Tayang'
              : 'Berakhir'
        ),
      }]),
    ],
    fields: () => [
      { name: 'title', label: 'Judul film', required: true },
      { name: 'genre', label: 'Genre (pisahkan dengan koma)', required: true, placeholder: 'Drama, Aksi' },
      { name: 'durationMinutes', label: 'Durasi (menit)', type: 'number', min: 1, required: true },
      USE_MOCK
        ? { name: 'rating', label: 'Rating usia', required: true, placeholder: 'SU, 13+, 17+' }
        : { name: 'rating', label: 'Rating (0 - 10)', type: 'number', min: 0, max: 10, step: 0.1, required: true, placeholder: '8.0' },
      {
        name: 'showUntil',
        label: 'Tayang sampai (opsional)',
        type: 'date',
        helpText: 'Kosongkan jika tayang terus. Setelah lewat tanggal ini, film otomatis berhenti tayang.',
      },
      ...(USE_MOCK ? [] : [{
        name: 'status',
        label: 'Status tayang',
        type: 'select',
        required: true,
        defaultValue: 'tayang',
        options: [
          { value: 'tayang', label: 'Tayang' },
          { value: 'nonaktif', label: 'Nonaktif' },
        ],
      }]),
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
      title: movie.title || '',
      genre: (movie.genre || []).join(', '),
      durationMinutes: String(movie.durationMinutes ?? ''),
      rating: movie.rating !== undefined && movie.rating !== null ? String(movie.rating) : '',
      showUntil: movie.showUntil || '',
      posterUrl: movie.posterUrl || '',
      synopsis: movie.synopsis || '',
      status: movie.status || 'tayang',
    }),
    fromForm: (values) => {
      const title = values.title.trim()
      const posterUrl = String(values.posterUrl || '').trim()
      const showUntil = String(values.showUntil || '').trim()
      if (USE_MOCK) {
        return {
          title,
          genre: values.genre.split(',').map((genre) => genre.trim()).filter(Boolean),
          durationMinutes: Number(values.durationMinutes),
          rating: String(values.rating).trim(),
          showUntil,
          posterUrl: posterUrl || createMoviePosterPlaceholder(title),
          synopsis: values.synopsis.trim(),
        }
      }
      return {
        title,
        genre: values.genre.split(',').map((genre) => genre.trim()).filter(Boolean),
        durationMinutes: Number(values.durationMinutes),
        rating: Number(values.rating),
        showUntil,
        posterUrl,
        synopsis: values.synopsis.trim(),
        status: values.status || 'tayang',
      }
    },
    validate: (values, rows, editingId) => {
      if (duplicateValue(rows, values.title.trim(), 'title', editingId)) throw new Error('Judul film sudah digunakan.')
      if (!values.genre.split(',').map((genre) => genre.trim()).filter(Boolean).length) throw new Error('Masukkan minimal satu genre.')
      if (!USE_MOCK && (Number(values.rating) < 0 || Number(values.rating) > 10)) throw new Error('Rating harus antara 0 dan 10.')
    },
    deleteNote: 'Semua jadwal tayang milik film ini yang belum memiliki pesanan akan ikut dihapus otomatis.',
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
    toForm: (cinema) => ({
      name: cinema.name || '',
      city: cinema.city || '',
      address: cinema.address || '',
    }),
    fromForm: (values) => ({
      name: values.name.trim(),
      city: values.city.trim(),
      address: values.address.trim(),
    }),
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
      { name: 'rows', label: 'Jumlah baris', type: 'number', min: 1, max: 26, required: true },
      { name: 'seatsPerRow', label: 'Kursi per baris', type: 'number', min: 1, max: 30, required: true },
    ],
    toForm: (studio) => ({
      cinemaId: studio.cinemaId || '',
      name: studio.name || '',
      type: studio.type || 'REGULAR',
      rows: String(studio.rows ?? ''),
      seatsPerRow: String(studio.seatsPerRow ?? ''),
    }),
    fromForm: (values) => ({
      cinemaId: values.cinemaId,
      name: values.name.trim(),
      type: values.type,
      rows: Number(values.rows),
      seatsPerRow: Number(values.seatsPerRow),
    }),
    validate: (values, rows, editingId) => {
      if (Number(values.rows) > 26) throw new Error('Jumlah baris maksimal 26 (A-Z).')
      if (Number(values.seatsPerRow) > 30) throw new Error('Kursi per baris maksimal 30.')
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
      {
        name: 'movieId',
        label: 'Film',
        type: 'select',
        required: true,
        options: (values) => optionsFrom(
          (refs.movies || []).filter((movie) => isMovieCurrentlyShowing(movie) || movie.id === values.movieId),
          (movie) => (movie.showUntil ? `${movie.title} (s.d. ${movie.showUntil})` : movie.title),
        ),
      },
      { name: 'cinemaId', label: 'Bioskop', type: 'select', required: true, options: optionsFrom(refs.cinemas || [], (cinema) => cinema.name) },
      { name: 'studioId', label: 'Studio', type: 'select', required: true, options: (values) => optionsFrom((refs.studios || []).filter((studio) => !values.cinemaId || studio.cinemaId === values.cinemaId), (studio) => studio.name) },
      { name: 'date', label: 'Tanggal tayang', type: 'date', required: true },
      { name: 'time', label: 'Jam tayang', type: 'time', required: true },
      { name: 'price', label: 'Harga tiket (Rp)', type: 'number', min: 1, required: true },
    ],
    toForm: (schedule) => ({
      movieId: schedule.movieId || '',
      cinemaId: schedule.cinemaId || '',
      studioId: schedule.studioId || '',
      date: schedule.date || '',
      time: schedule.time || '',
      price: String(schedule.price ?? ''),
    }),
    fromForm: (values) => ({
      movieId: values.movieId,
      cinemaId: values.cinemaId,
      studioId: values.studioId,
      date: values.date,
      time: values.time,
      price: Number(values.price),
    }),
    validate: (values, rows, editingId, refs) => {
      if (!getShowingDates().includes(values.date)) throw new Error('Tanggal jadwal harus hari ini sampai 4 hari ke depan.')
      const studio = refs.studios.find((item) => item.id === values.studioId)
      if (!studio || studio.cinemaId !== values.cinemaId) throw new Error('Studio tidak sesuai dengan bioskop yang dipilih.')
      const selectedMovie = refs.movies.find((movie) => movie.id === values.movieId)
      if (!selectedMovie) throw new Error('Film yang dipilih tidak ditemukan.')
      if (selectedMovie.status === 'nonaktif') throw new Error('Film berstatus nonaktif dan tidak dapat dijadwalkan.')
      if (selectedMovie.showUntil && values.date > selectedMovie.showUntil) {
        throw new Error(`Tanggal jadwal melebihi batas tayang film (${selectedMovie.showUntil}).`)
      }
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
      {
        key: 'value',
        label: 'Nilai',
        render: (promo) => {
          if (promo.type === 'discount' || (!USE_MOCK && promo.type === 'bundling')) return `${promo.value}%`
          if (promo.type === 'buy-one-get-one' || promo.type === 'buy-two-get-one') {
            return promo.value > 0 ? promo.value : 'Gratis tiket'
          }
          return formatPrice(promo.value)
        },
      },
      { key: 'validity', label: 'Masa Berlaku', render: (promo) => `${String(promo.validFrom || '').slice(0, 10)} — ${String(promo.validUntil || '').slice(0, 10)}` },
      ...(USE_MOCK ? [] : [{ key: 'active', label: 'Status', render: (promo) => (promo.active === false ? 'Nonaktif' : 'Aktif') }]),
    ],
    fields: () => [
      { name: 'code', label: 'Kode promo', required: true },
      { name: 'name', label: 'Nama promo', required: true },
      { name: 'type', label: 'Jenis promo', type: 'select', required: true, options: promoTypes },
      { name: 'value', label: USE_MOCK ? 'Nilai (persen/Rp)' : 'Nilai (persen/Rp, 0 untuk BOGO/B2G1)', type: 'number', min: 0, required: true },
      { name: 'minSeats', label: 'Minimal kursi', type: 'number', min: 1, max: USE_MOCK ? undefined : 6, required: true },
      { name: 'validFrom', label: 'Berlaku mulai', type: 'date', required: true },
      { name: 'validUntil', label: 'Berlaku sampai', type: 'date', required: true },
      ...(USE_MOCK ? [] : [{
        name: 'active',
        label: 'Status promo',
        type: 'select',
        required: true,
        defaultValue: 'true',
        options: [
          { value: 'true', label: 'Aktif' },
          { value: 'false', label: 'Nonaktif' },
        ],
      }]),
      { name: 'description', label: 'Deskripsi', type: 'textarea', required: USE_MOCK },
    ],
    toForm: (promo) => ({
      code: promo.code || '',
      name: promo.name || '',
      type: promo.type || 'discount',
      value: String(promo.value ?? 0),
      minSeats: String(promo.minSeats || 1),
      validFrom: String(promo.validFrom || '').slice(0, 10),
      validUntil: String(promo.validUntil || '').slice(0, 10),
      description: promo.description || '',
      active: promo.active === false ? 'false' : 'true',
    }),
    fromForm: (values) => {
      const payload = {
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
        type: values.type,
        value: Number(values.value),
        minSeats: Number(values.minSeats),
        validFrom: USE_MOCK ? values.validFrom : new Date(`${values.validFrom}T00:00:00`).toISOString(),
        validUntil: USE_MOCK ? values.validUntil : new Date(`${values.validUntil}T23:59:59.999`).toISOString(),
        description: String(values.description || '').trim(),
      }
      if (!USE_MOCK) {
        payload.active = values.active !== 'false' && values.active !== false
      }
      return payload
    },
    validate: (values, rows, editingId) => {
      if (duplicateValue(rows, values.code.trim(), 'code', editingId)) throw new Error('Kode promo sudah digunakan.')
      if (values.validUntil < values.validFrom) throw new Error('Tanggal akhir promo harus setelah tanggal mulai.')
      if (!USE_MOCK && ['discount', 'bundling'].includes(values.type) && Number(values.value) > 100) {
        throw new Error('Potongan persentase maksimal 100%.')
      }
      if (USE_MOCK && values.type === 'discount' && Number(values.value) > 100) {
        throw new Error('Potongan persentase maksimal 100%.')
      }
      if (!USE_MOCK && Number(values.minSeats) > 6) {
        throw new Error('Minimal kursi promo maksimal 6.')
      }
    },
  },
}
