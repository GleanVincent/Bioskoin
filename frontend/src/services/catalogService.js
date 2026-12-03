import { cinemas, getShowingDates, movies, promos, schedules, studios } from '../data/mockData.js'
import api, { createMockResourceService, getResponseData, USE_MOCK } from './api.js'

const TMDB_BASE = 'https://api.themoviedb.org/3'
const TMDB_IMG = 'https://image.tmdb.org/t/p'
const TMDB_KEY = import.meta.env?.VITE_TMDB_API_KEY || ''
const OVERRIDES_KEY = 'bioskoin_tmdb_overrides'
const DELETED_TMDB_KEY = 'bioskoin_tmdb_deleted'

const makeCrud = (endpoint, storageKey, idPrefix, initialData) => {
  const repo = createMockResourceService({ storageKey, idPrefix, initialData })
  return {
    list: () => (USE_MOCK ? repo.list() : getResponseData(api.get(endpoint))),
    getById: (id) => (USE_MOCK ? repo.getById(id) : getResponseData(api.get(`${endpoint}/${id}`))),
    create: (data) => (USE_MOCK ? repo.create(data) : getResponseData(api.post(endpoint, data))),
    update: (id, data) => (USE_MOCK ? repo.update(id, data) : getResponseData(api.patch(`${endpoint}/${id}`, data))),
    remove: (id) => (USE_MOCK ? repo.remove(id) : getResponseData(api.delete(`${endpoint}/${id}`))),
  }
}

const movieCrud = makeCrud('/movies', 'bioskoin_admin_movies', 'movie', movies)
const cinemaCrud = makeCrud('/cinemas', 'bioskoin_admin_cinemas', 'cinema', cinemas)
const studioCrud = makeCrud('/studios', 'bioskoin_admin_studios', 'studio', studios)
const scheduleCrud = makeCrud('/schedules', 'bioskoin_admin_schedules', 'schedule', schedules)
const promoCrud = makeCrud('/promos', 'bioskoin_admin_promos', 'promo', promos)

// --- TMDB Helpers ---
let genreCache = null
const listCache = new Map()
const detailCache = new Map()

const tmdbEnabled = () => Boolean(TMDB_KEY && typeof localStorage !== 'undefined')
const hasLatinLetters = (text) => /[A-Za-z]/.test(text || '')

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

const fetchTmdb = async (path, params = {}) => {
  const url = new URL(`${TMDB_BASE}${path}`)
  url.searchParams.set('api_key', TMDB_KEY)
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value))
  })
  const response = await fetch(url)
  if (!response.ok) throw new Error(`TMDB error ${response.status}`)
  return response.json()
}

const getGenreMap = async () => {
  if (genreCache) return genreCache
  const data = await fetchTmdb('/genre/movie/list', { language: 'id-ID' })
  genreCache = new Map((data.genres || []).map((g) => [g.id, g.name]))
  return genreCache
}

const mapTmdbItem = (idItem, enItem, genreMap, category) => {
  const posterPath = idItem.poster_path || enItem?.poster_path
  const backdropPath = idItem.backdrop_path || enItem?.backdrop_path
  const genre = (idItem.genre_ids || []).map((id) => genreMap.get(id)).filter(Boolean)
  const title = hasLatinLetters(idItem.title) ? idItem.title : (enItem?.title || idItem.title)
  const synopsis = idItem.overview?.trim() || enItem?.overview?.trim() || 'Sinopsis film tersedia di halaman detail.'

  return {
    id: `tmdb-${idItem.id}`,
    tmdbId: idItem.id,
    title,
    genre: genre.length ? genre : ['Umum'],
    durationMinutes: 120,
    rating: idItem.adult ? '17+' : '13+',
    tmdbScore: Number((idItem.vote_average || 0).toFixed(1)),
    releaseDate: idItem.release_date || '',
    posterUrl: posterPath ? `${TMDB_IMG}/w500${posterPath}` : '',
    backdropUrl: backdropPath ? `${TMDB_IMG}/w1280${backdropPath}` : '',
    synopsis,
    category,
  }
}

const fetchTmdbList = async (cacheKey, endpoint, category, extraParams = {}) => {
  if (listCache.has(cacheKey)) return listCache.get(cacheKey)
  const [idData, enData, genreMap] = await Promise.all([
    fetchTmdb(endpoint, { language: 'id-ID', region: 'ID', page: 1, ...extraParams }),
    fetchTmdb(endpoint, { language: 'en-US', region: 'ID', page: 1, ...extraParams }),
    getGenreMap(),
  ])
  const enById = new Map((enData.results || []).map((item) => [item.id, item]))
  const items = (idData.results || [])
    .filter((item) => item.poster_path || enById.get(item.id)?.poster_path)
    .map((item) => mapTmdbItem(item, enById.get(item.id), genreMap, category))
  listCache.set(cacheKey, items)
  return items
}

const applyAdminMovieEdits = (tmdbItems) => {
  const overrides = readJson(OVERRIDES_KEY, {})
  const deleted = new Set(readJson(DELETED_TMDB_KEY, []))
  const customSaved = localStorage.getItem('bioskoin_admin_movies')
  const customItems = customSaved ? JSON.parse(customSaved).filter((m) => !String(m.id).startsWith('tmdb-')) : []

  const merged = tmdbItems
    .filter((item) => !deleted.has(item.id))
    .map((item) => (overrides[item.id] ? { ...item, ...overrides[item.id], id: item.id } : item))

  return [...customItems, ...merged]
}

// --- Film ---
export const getMovies = async (params = {}) => {
  if (!USE_MOCK) {
    const result = await getResponseData(api.get('/movies', {
      params: { limit: 100, ...params },
    }))
    return Array.isArray(result) ? result : (result?.items || [])
  }

  if (tmdbEnabled()) {
    try {
      const tmdbMovies = await fetchTmdbList('now_playing', '/movie/now_playing', 'now_playing')
      return applyAdminMovieEdits(tmdbMovies)
    } catch {
      // fallback ke mockData jika offline
    }
  }
  return movieCrud.list()
}

export const getUpcomingMovies = async () => {
  if (!USE_MOCK) return []
  if (!tmdbEnabled()) return []
  try {
    return await fetchTmdbList('upcoming', '/movie/upcoming', 'upcoming')
  } catch {
    return []
  }
}

export const searchTmdbMovies = async (queryText) => {
  const q = String(queryText || '').trim()
  if (!q) return getMovies()
  if (!USE_MOCK) {
    return getMovies({ q })
  }
  if (!tmdbEnabled()) {
    const all = await getMovies()
    return all.filter((m) => m.title.toLowerCase().includes(q.toLowerCase()))
  }
  return fetchTmdbList(`search:${q.toLowerCase()}`, '/search/movie', 'search', { query: q })
}

export const getMovieById = async (id) => {
  if (!USE_MOCK) {
    return movieCrud.getById(id)
  }
  if (String(id).startsWith('tmdb-')) {
    const tmdbId = String(id).replace('tmdb-', '')
    if (tmdbEnabled()) {
      const overrides = typeof localStorage !== 'undefined' ? readJson(OVERRIDES_KEY, {}) : {}
      if (detailCache.has(id)) {
        const cached = detailCache.get(id)
        return overrides[id] ? { ...cached, ...overrides[id], id } : cached
      }
      try {
        const [idMovie, enMovie] = await Promise.all([
          fetchTmdb(`/movie/${tmdbId}`, { language: 'id-ID', append_to_response: 'credits,videos,release_dates' }),
          fetchTmdb(`/movie/${tmdbId}`, { language: 'en-US', append_to_response: 'videos' }),
        ])
        const videos = [...(idMovie.videos?.results || []), ...(enMovie.videos?.results || [])]
        const trailer =
          videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
          videos.find((v) => v.site === 'YouTube')
        const idRelease = (idMovie.release_dates?.results || []).find((r) => r.iso_3166_1 === 'ID')
        const cert = idRelease?.release_dates?.find((r) => r.certification)?.certification

        const detail = {
          id,
          tmdbId: idMovie.id,
          title: hasLatinLetters(idMovie.title) ? idMovie.title : (enMovie.title || idMovie.title),
          genre: (idMovie.genres || []).map((g) => g.name).filter(Boolean),
          durationMinutes: idMovie.runtime || enMovie.runtime || 120,
          rating: cert || (idMovie.adult ? '17+' : '13+'),
          tmdbScore: Number((idMovie.vote_average || 0).toFixed(1)),
          releaseDate: idMovie.release_date || '',
          posterUrl: (idMovie.poster_path || enMovie.poster_path)
            ? `${TMDB_IMG}/w500${idMovie.poster_path || enMovie.poster_path}`
            : '',
          backdropUrl: (idMovie.backdrop_path || enMovie.backdrop_path)
            ? `${TMDB_IMG}/w1280${idMovie.backdrop_path || enMovie.backdrop_path}`
            : '',
          synopsis: idMovie.overview?.trim() || enMovie.overview?.trim() || 'Sinopsis belum tersedia.',
          actors: (idMovie.credits?.cast || []).slice(0, 8).map((person) => ({
            id: person.id,
            name: person.name,
            character: person.character || '',
            photoUrl: person.profile_path ? `${TMDB_IMG}/w185${person.profile_path}` : '',
          })),
          trailerKey: trailer?.key || '',
          trailerUrl: trailer?.key ? `https://www.youtube.com/watch?v=${trailer.key}` : '',
        }
        detailCache.set(id, detail)
        return overrides[id] ? { ...detail, ...overrides[id], id } : detail
      } catch {
        // fallback ke list cache atau mock
      }
    }
  }
  return movieCrud.getById(id)
}

export const createMovie = (data) => {
  if (USE_MOCK && tmdbEnabled() && !localStorage.getItem('bioskoin_admin_movies')) {
    localStorage.setItem('bioskoin_admin_movies', JSON.stringify([]))
  }
  return movieCrud.create(data)
}

export const updateMovie = (id, data) => {
  if (USE_MOCK && String(id).startsWith('tmdb-')) {
    const overrides = readJson(OVERRIDES_KEY, {})
    overrides[id] = { ...(overrides[id] || {}), ...data, id }
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides))
    return Promise.resolve(overrides[id])
  }
  return movieCrud.update(id, data)
}

export const deleteMovie = async (id, { cascade = true } = {}) => {
  if (USE_MOCK && String(id).startsWith('tmdb-')) {
    const deleted = readJson(DELETED_TMDB_KEY, [])
    if (!deleted.includes(id)) deleted.push(id)
    localStorage.setItem(DELETED_TMDB_KEY, JSON.stringify(deleted))
    return { id, deleted: true }
  }
  if (USE_MOCK) {
    const result = await movieCrud.remove(id)
    const currentSchedules = await scheduleCrud.list()
    const remainingSchedules = currentSchedules.filter((schedule) => schedule.movieId !== id)
    if (remainingSchedules.length !== currentSchedules.length && typeof localStorage !== 'undefined') {
      localStorage.setItem('bioskoin_admin_schedules', JSON.stringify(remainingSchedules))
    }
    return result
  }
  return getResponseData(api.delete(`/movies/${id}`, {
    params: cascade ? { cascade: 'true' } : undefined,
  }))
}

// --- Bioskop & Studio ---
export const getCinemas = cinemaCrud.list
export const getCinemaById = cinemaCrud.getById
export const createCinema = cinemaCrud.create
export const updateCinema = cinemaCrud.update
export const deleteCinema = cinemaCrud.remove

export const getStudios = async (cinemaId) => {
  if (!USE_MOCK) return getResponseData(api.get('/studios', { params: cinemaId ? { cinemaId } : undefined }))
  const items = await studioCrud.list()
  return cinemaId ? items.filter((studio) => studio.cinemaId === cinemaId) : items
}
export const getStudioById = studioCrud.getById
export const createStudio = studioCrud.create
export const updateStudio = studioCrud.update
export const deleteStudio = studioCrud.remove

// --- Jadwal (termasuk jadwal otomatis untuk film TMDB di mode mock) ---
const tmdbScheduleSlots = [
  { cinemaId: 'cinema-1', studioId: 'studio-1', time: '13:30', price: 50000 },
  { cinemaId: 'cinema-1', studioId: 'studio-2', time: '16:15', price: 75000 },
  { cinemaId: 'cinema-1', studioId: 'studio-2', time: '19:30', price: 80000 },
  { cinemaId: 'cinema-2', studioId: 'studio-3', time: '15:00', price: 55000 },
  { cinemaId: 'cinema-2', studioId: 'studio-3', time: '20:30', price: 65000 },
]

const buildTmdbSchedules = (movieId) => {
  const tmdbId = String(movieId).replace('tmdb-', '')
  const dates = getShowingDates()
  return dates.flatMap((date, dayIndex) =>
    tmdbScheduleSlots.map((slot, slotIndex) => ({
      id: `tmdb-sch-${tmdbId}-${dayIndex}-${slotIndex}`,
      movieId,
      cinemaId: slot.cinemaId,
      studioId: slot.studioId,
      date,
      time: slot.time,
      price: slot.price,
    })),
  )
}

const parseTmdbScheduleId = (scheduleId) => {
  const match = /^tmdb-sch-(\d+)-(\d+)-(\d+)$/.exec(String(scheduleId))
  if (!match) return null
  const [, tmdbId, dayStr, slotStr] = match
  const dates = getShowingDates()
  const date = dates[Number(dayStr)]
  const slot = tmdbScheduleSlots[Number(slotStr)]
  if (!date || !slot) return null
  return {
    id: scheduleId,
    movieId: `tmdb-${tmdbId}`,
    cinemaId: slot.cinemaId,
    studioId: slot.studioId,
    date,
    time: slot.time,
    price: slot.price,
  }
}

export const getShowingDatesForBooking = () => Promise.resolve(getShowingDates())

export const getSchedules = async ({ date, movieId, cinemaId, includeTmdb = false } = {}) => {
  if (!USE_MOCK) return getResponseData(api.get('/schedules', { params: { date, movieId, cinemaId } }))
  const saved = await scheduleCrud.list()
  let items = saved

  if (movieId && String(movieId).startsWith('tmdb-')) {
    const hasCustom = saved.some((s) => s.movieId === movieId)
    if (!hasCustom) items = [...saved, ...buildTmdbSchedules(movieId)]
  } else if (includeTmdb && tmdbEnabled()) {
    const tmdbMovies = await getMovies().catch(() => [])
    const generated = tmdbMovies
      .filter((m) => String(m.id).startsWith('tmdb-'))
      .slice(0, 4)
      .flatMap((m) => buildTmdbSchedules(m.id))
    items = [...saved, ...generated]
  }

  return items.filter(
    (schedule) =>
      (!date || schedule.date === date) &&
      (!movieId || schedule.movieId === movieId) &&
      (!cinemaId || schedule.cinemaId === cinemaId),
  )
}

export const getScheduleById = async (id) => {
  if (USE_MOCK && String(id).startsWith('tmdb-sch-')) {
    return parseTmdbScheduleId(id)
  }
  return scheduleCrud.getById(id)
}
export const createSchedule = scheduleCrud.create
export const updateSchedule = scheduleCrud.update
export const deleteSchedule = scheduleCrud.remove

// --- Promo ---
export const getPromos = promoCrud.list
export const getPromoByCode = async (code) => {
  if (!USE_MOCK) return getResponseData(api.get(`/promos/${encodeURIComponent(code)}`))
  const items = await promoCrud.list()
  return items.find((promo) => promo.code.toLowerCase() === String(code).toLowerCase()) || null
}
export const createPromo = promoCrud.create
export const updatePromo = promoCrud.update
export const deletePromo = promoCrud.remove

export const validateCheckoutPromo = async ({ scheduleId, seats, promoCode, pointsToUse = 0 }) => {
  if (USE_MOCK) throw new Error('Validasi promo server hanya tersedia di mode API')
  return getResponseData(api.post('/promos/validate', {
    scheduleId,
    kursi: seats,
    ...(promoCode ? { kodePromo: promoCode } : {}),
    gunakanPoin: pointsToUse,
  }))
}
