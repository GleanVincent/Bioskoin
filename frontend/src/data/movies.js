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

const makeMovie = (
  id,
  title,
  genre,
  durationMinutes,
  rating,
  synopsis,
  accentColor,
  secondaryColor,
  posterUrl = posterPlaceholder(title, accentColor, secondaryColor),
) => ({
  id,
  title,
  genre,
  durationMinutes,
  rating,
  posterUrl,
  synopsis,
})

export const movies = [
  makeMovie('movie-1', 'Pelita Senja', ['Drama', 'Romantis'], 118, '13+', 'Dua sahabat lama bertemu kembali saat kota tempat mereka tumbuh berubah.', '#2E96F3', '#1A3E72'),
  makeMovie('movie-2', 'Orbit Terakhir', ['Sci-Fi', 'Petualangan'], 132, 'SU', 'Tim astronot bertaruh dengan waktu untuk menyelamatkan koloni terakhir.', '#38BDF8', '#0F2E4E'),
  makeMovie('movie-3', 'Bayangan Kota', ['Thriller', 'Misteri'], 104, '17+', 'Seorang detektif mengejar jejak yang menghubungkan masa lalu dengan malam ini.', '#6366F1', '#181E3C'),
  makeMovie('movie-4', 'Langit Pagi', ['Drama', 'Keluarga'], 110, 'SU', 'Seorang anak dan kakeknya memulai perjalanan untuk menemukan rumah lama mereka.', '#F59E0B', '#1C2E4A'),
  makeMovie('movie-5', 'Operasi Merdeka', ['Aksi', 'Thriller'], 126, '13+', 'Sebuah tim penyelamat berpacu dengan waktu di tengah krisis kota.', '#EF4444', '#1E293B'),
  makeMovie('movie-6', 'Hutan Ajaib', ['Fantasi', 'Petualangan'], 101, 'SU', 'Dua saudara menemukan dunia tersembunyi di balik hutan dekat rumah.', '#10B981', '#0F2D3A'),
  makeMovie('movie-7', 'Tawa Tengah Malam', ['Komedi', 'Romantis'], 98, '13+', 'Pertemuan tak terduga mengubah rencana hidup seorang komika pemula.', '#EC4899', '#1E223D'),
  makeMovie('movie-8', 'Jejak Nusantara', ['Dokumenter', 'Petualangan'], 115, 'SU', 'Perjalanan lintas pulau mengungkap kisah alam dan budaya Indonesia.', '#06B6D4', '#10314B'),
  makeMovie('movie-9', 'Avatar: Fire and Ash', ['Sci-Fi', 'Petualangan'], 197, '13+', 'Jake dan Neytiri menghadapi konflik baru yang mengancam keluarga mereka di Pandora.', '#2E96F3', '#163864', '/images/Avatar_Fire_and_Ash-film_poster.jpeg'),
]
