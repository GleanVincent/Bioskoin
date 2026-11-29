const posterPlaceholder = (title, color) => {
  const safeTitle = title.replace(/[&<>"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
  })[character])
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#2C221E"/></linearGradient></defs><rect width="400" height="600" fill="url(#g)"/><circle cx="300" cy="145" r="115" fill="#F5EFE6" opacity=".08"/><path d="M0 430 140 270l100 110 75-90 85 100v210H0z" fill="#F5EFE6" opacity=".09"/><text x="32" y="500" fill="#F5EFE6" font-family="Arial,sans-serif" font-size="32" font-weight="700">${safeTitle}</text><text x="34" y="540" fill="#D5C7B8" font-family="Arial,sans-serif" font-size="15" letter-spacing="5">BIOSKOIN ORIGINAL</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export const createMoviePosterPlaceholder = (title) => posterPlaceholder(title, '#A63A33')

const makeMovie = (id, title, genre, durationMinutes, rating, synopsis, color, posterUrl = posterPlaceholder(title, color)) => ({
  id,
  title,
  genre,
  durationMinutes,
  rating,
  posterUrl,
  synopsis,
})

export const movies = [
  makeMovie('movie-1', 'Pelita Senja', ['Drama', 'Romantis'], 118, '13+', 'Dua sahabat lama bertemu kembali saat kota tempat mereka tumbuh berubah.', '#A63A33'),
  makeMovie('movie-2', 'Orbit Terakhir', ['Sci-Fi', 'Petualangan'], 132, 'SU', 'Tim astronot bertaruh dengan waktu untuk menyelamatkan koloni terakhir.', '#7A6A60'),
  makeMovie('movie-3', 'Bayangan Kota', ['Thriller', 'Misteri'], 104, '17+', 'Seorang detektif mengejar jejak yang menghubungkan masa lalu dengan malam ini.', '#2C221E'),
  makeMovie('movie-4', 'Langit Pagi', ['Drama', 'Keluarga'], 110, 'SU', 'Seorang anak dan kakeknya memulai perjalanan untuk menemukan rumah lama mereka.', '#C59B27'),
  makeMovie('movie-5', 'Operasi Merdeka', ['Aksi', 'Thriller'], 126, '13+', 'Sebuah tim penyelamat berpacu dengan waktu di tengah krisis kota.', '#A63A33'),
  makeMovie('movie-6', 'Hutan Ajaib', ['Fantasi', 'Petualangan'], 101, 'SU', 'Dua saudara menemukan dunia tersembunyi di balik hutan dekat rumah.', '#7A6A60'),
  makeMovie('movie-7', 'Tawa Tengah Malam', ['Komedi', 'Romantis'], 98, '13+', 'Pertemuan tak terduga mengubah rencana hidup seorang komika pemula.', '#2C221E'),
  makeMovie('movie-8', 'Jejak Nusantara', ['Dokumenter', 'Petualangan'], 115, 'SU', 'Perjalanan lintas pulau mengungkap kisah alam dan budaya Indonesia.', '#C59B27'),
  makeMovie('movie-9', 'Avatar: Fire and Ash', ['Sci-Fi', 'Petualangan'], 197, '13+', 'Jake dan Neytiri menghadapi konflik baru yang mengancam keluarga mereka di Pandora.', '#7A6A60', '/images/Avatar_Fire_and_Ash-film_poster.jpeg'),
]
