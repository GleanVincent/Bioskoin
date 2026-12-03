const posterPlaceholder = (title, accentColor, secondaryColor = '#0F2544') => {
  const safeTitle = title.replace(/[&<>"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
  })[character])
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><defs><linearGradient id="bg" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="${secondaryColor}"/><stop offset="55%" stop-color="#0E1A2C"/><stop offset="100%" stop-color="#070C14"/></linearGradient><radialGradient id="glow" cx="0.65" cy="0.28" r="0.6"><stop offset="0%" stop-color="${accentColor}" stop-opacity="0.55"/><stop offset="60%" stop-color="${accentColor}" stop-opacity="0.12"/><stop offset="100%" stop-color="#070C14" stop-opacity="0"/></radialGradient><linearGradient id="beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.12"/><stop offset="100%" stop-color="${accentColor}" stop-opacity="0"/></linearGradient><linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1"><stop offset="45%" stop-color="#070C14" stop-opacity="0"/><stop offset="100%" stop-color="#060A12" stop-opacity="0.92"/></linearGradient></defs><rect width="400" height="600" fill="url(#bg)"/><rect width="400" height="600" fill="url(#glow)"/><polygon points="180,0 400,0 400,290 60,420" fill="url(#beam)" opacity="0.6"/><circle cx="275" cy="175" r="96" fill="${accentColor}" opacity="0.18"/><circle cx="275" cy="175" r="64" fill="none" stroke="#93C5FD" stroke-opacity="0.22" stroke-width="1.5"/><circle cx="110" cy="285" r="140" fill="${accentColor}" opacity="0.08"/><rect x="28" y="28" width="344" height="544" rx="18" fill="none" stroke="#FFFFFF" stroke-opacity="0.08"/><rect width="400" height="600" fill="url(#vignette)"/><rect x="32" y="446" width="44" height="3" rx="1.5" fill="${accentColor}"/><text x="32" y="498" fill="#F8FAFC" font-family="Inter,Arial,sans-serif" font-size="31" font-weight="800">${safeTitle}</text><text x="34" y="536" fill="#7CC4FF" font-family="Inter,Arial,sans-serif" font-size="13" font-weight="600" letter-spacing="4.5">BIOSKOIN ORIGINAL</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export const createMoviePosterPlaceholder = (title) => posterPlaceholder(title, '#2E96F3', '#163864')

const makeMovie = (id, title, genre, durationMinutes, rating, synopsis, accentColor, secondaryColor, posterUrl = posterPlaceholder(title, accentColor, secondaryColor)) => ({
  id,
  title,
  genre,
  durationMinutes,
  rating,
  posterUrl,
  synopsis,
})

export const movies = [
  makeMovie('movie-1', 'Pelita Senja', ['Drama', 'Romantis'], 118, '13+', 'Dua sahabat lama bertemu kembali saat kota tempat mereka tumbuh berubah.', '#2E96F3', '#1A3E72', '/images/Avatar_Fire_and_Ash.jpg'),
  makeMovie('movie-2', 'Orbit Terakhir', ['Sci-Fi', 'Petualangan'], 132, 'SU', 'Tim astronot bertaruh dengan waktu untuk menyelamatkan koloni terakhir.', '#38BDF8', '#0F2E4E'),
  makeMovie('movie-3', 'Bayangan Kota', ['Thriller', 'Misteri'], 104, '17+', 'Seorang detektif mengejar jejak yang menghubungkan masa lalu dengan malam ini.', '#6366F1', '#181E3C'),
  makeMovie('movie-4', 'Langit Pagi', ['Drama', 'Keluarga'], 110, 'SU', 'Seorang anak dan kakeknya memulai perjalanan untuk menemukan rumah lama mereka.', '#F59E0B', '#1C2E4A'),
  makeMovie('movie-5', 'Operasi Merdeka', ['Aksi', 'Thriller'], 126, '13+', 'Sebuah tim penyelamat berpacu dengan waktu di tengah krisis kota.', '#EF4444', '#1E293B'),
  makeMovie('movie-6', 'Hutan Ajaib', ['Fantasi', 'Petualangan'], 101, 'SU', 'Dua saudara menemukan dunia tersembunyi di balik hutan dekat rumah.', '#10B981', '#0F2D3A'),
  makeMovie('movie-7', 'Tawa Tengah Malam', ['Komedi', 'Romantis'], 98, '13+', 'Pertemuan tak terduga mengubah rencana hidup seorang komika pemula.', '#EC4899', '#1E223D'),
  makeMovie('movie-8', 'Jejak Nusantara', ['Dokumenter', 'Petualangan'], 115, 'SU', 'Perjalanan lintas pulau mengungkap kisah alam dan budaya Indonesia.', '#06B6D4', '#10314B'),
  makeMovie('movie-9', 'Avatar: Fire and Ash', ['Sci-Fi', 'Petualangan'], 197, '13+', 'Jake dan Neytiri menghadapi konflik baru yang mengancam keluarga mereka di Pandora.', '#2E96F3', '#163864', '/images/Avatar_Fire_and_Ash-film_poster.jpeg'),
]

export const cinemas = [
  { id: 'cinema-1', name: 'BIOSKOIN Citra Raya', city: 'Bandung', address: 'Jl. Citra Raya No. 10' },
  { id: 'cinema-2', name: 'BIOSKOIN Galaxy', city: 'Jakarta', address: 'Jl. Galaksi Utama No. 25' },
]

export const studios = [
  { id: 'studio-1', cinemaId: 'cinema-1', name: 'Studio 1', type: 'REGULAR', rows: 8, seatsPerRow: 12 },
  { id: 'studio-2', cinemaId: 'cinema-1', name: 'Studio 2', type: 'PREMIUM', rows: 6, seatsPerRow: 10 },
  { id: 'studio-3', cinemaId: 'cinema-2', name: 'Studio 1', type: 'REGULAR', rows: 8, seatsPerRow: 12 },
]

const toDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const getShowingDates = (start = new Date()) =>
  Array.from({ length: 5 }, (_, index) => {
    const date = new Date(start)
    date.setDate(date.getDate() + index)
    return toDateKey(date)
  })

const dates = getShowingDates()

export const schedules = [
  { id: 'schedule-1', movieId: 'movie-1', cinemaId: 'cinema-1', studioId: 'studio-1', date: dates[0], time: '13:30', price: 50000 },
  { id: 'schedule-2', movieId: 'movie-1', cinemaId: 'cinema-1', studioId: 'studio-2', date: dates[0], time: '19:30', price: 80000 },
  { id: 'schedule-3', movieId: 'movie-2', cinemaId: 'cinema-1', studioId: 'studio-1', date: dates[1], time: '16:00', price: 55000 },
  { id: 'schedule-4', movieId: 'movie-2', cinemaId: 'cinema-2', studioId: 'studio-3', date: dates[2], time: '20:00', price: 60000 },
  { id: 'schedule-5', movieId: 'movie-3', cinemaId: 'cinema-2', studioId: 'studio-3', date: dates[3], time: '21:15', price: 60000 },
]

export const initialBookedSeats = {
  'schedule-1': ['A3', 'A4', 'D6', 'H9'],
  'schedule-2': ['B2', 'B3', 'E7', 'G8'],
  'schedule-3': ['C4', 'C5', 'F9'],
  'schedule-4': ['A1', 'D5', 'H10'],
  'schedule-5': ['B6', 'E4', 'G7'],
}

export const promos = [
  { id: 'promo-1', code: 'HEMAT20', name: 'Senin Hemat', type: 'discount', value: 20, minSeats: 1, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Potongan 20%' },
  { id: 'promo-2', code: 'POTONG15', name: 'Potongan Rp15.000', type: 'discount-amount', value: 15000, minSeats: 2, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Potongan langsung Rp15.000, minimal 2 kursi' },
  { id: 'promo-3', code: 'DUO50', name: 'Bundling Berdua', type: 'bundling', value: 50000, minSeats: 2, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Setiap 2 tiket hanya Rp50.000' },
  { id: 'promo-4', code: 'BOGO', name: 'Buy 1 Get 1', type: 'buy-one-get-one', value: 1, minSeats: 2, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Beli 1 tiket, gratis 1 tiket' },
  { id: 'promo-5', code: 'BUY2GET1', name: 'Buy 2 Get 1', type: 'buy-two-get-one', value: 1, minSeats: 3, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Beli 2 tiket, gratis 1 tiket' },
  { id: 'promo-6', code: 'NEWYEAR', name: 'Promo Tahun Baru', type: 'discount', value: 10, minSeats: 1, validFrom: '2026-01-01', validUntil: '2026-01-31', description: 'Potongan 10% (sudah berakhir)' },
]

export const users = [
  { id: 'user-1', name: 'Rani Pelanggan', email: 'rani@example.com', role: 'pelanggan', points: 12500 },
  { id: 'user-2', name: 'Admin BIOSKOIN', email: 'admin@example.com', role: 'admin', points: 0 },
]
