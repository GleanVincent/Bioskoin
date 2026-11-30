import { cinemas, getShowingDates, movies, promos, schedules, studios } from '../data/mockData.js'
import api, { createMockResourceService, getResponseData, USE_MOCK } from './api.js'

const makeCrud = (endpoint, storageKey, idPrefix, initialData) => {
  const repo = createMockResourceService({ storageKey, idPrefix, initialData })
  return {
    list: () => (USE_MOCK ? repo.list() : getResponseData(api.get(endpoint))),
    getById: (id) => (USE_MOCK ? repo.getById(id) : getResponseData(api.get(`${endpoint}/${id}`))),
    create: (data) => (USE_MOCK ? repo.create(data) : getResponseData(api.post(endpoint, data))),
    update: (id, data) => (USE_MOCK ? repo.update(id, data) : getResponseData(api.patch(`${endpoint}/${id}`, data))),
    remove: (id) => (USE_MOCK ? repo.remove(id) : getResponseData(api.delete(`${endpoint}/${id}`))),
    repo,
  }
}

const movieCrud = makeCrud('/movies', 'bioskoin_admin_movies', 'movie', movies)
const cinemaCrud = makeCrud('/cinemas', 'bioskoin_admin_cinemas', 'cinema', cinemas)
const studioCrud = makeCrud('/studios', 'bioskoin_admin_studios', 'studio', studios)
const scheduleCrud = makeCrud('/schedules', 'bioskoin_admin_schedules', 'schedule', schedules)
const promoCrud = makeCrud('/promos', 'bioskoin_admin_promos', 'promo', promos)

// Film
export const getMovies = async (params) => {
  if (USE_MOCK) return movieCrud.list()
  const result = await getResponseData(api.get('/movies', { params }))
  return Array.isArray(result) ? result : result.items
}
export const getMovieById = movieCrud.getById
export const createMovie = movieCrud.create
export const updateMovie = movieCrud.update
export const deleteMovie = movieCrud.remove

// Bioskop
export const getCinemas = cinemaCrud.list
export const getCinemaById = cinemaCrud.getById
export const createCinema = cinemaCrud.create
export const updateCinema = cinemaCrud.update
export const deleteCinema = cinemaCrud.remove

// Studio
export const getStudios = async (cinemaId) => {
  if (!USE_MOCK) return getResponseData(api.get('/studios', { params: cinemaId ? { cinemaId } : undefined }))
  const items = await studioCrud.list()
  return cinemaId ? items.filter((studio) => studio.cinemaId === cinemaId) : items
}
export const getStudioById = studioCrud.getById
export const createStudio = studioCrud.create
export const updateStudio = studioCrud.update
export const deleteStudio = studioCrud.remove

// Jadwal
export const getShowingDatesForBooking = () => Promise.resolve(getShowingDates())
export const getSchedules = async ({ date, movieId, cinemaId } = {}) => {
  if (!USE_MOCK) return getResponseData(api.get('/schedules', { params: { date, movieId, cinemaId } }))
  const items = await scheduleCrud.list()
  return items.filter(
    (schedule) =>
      (!date || schedule.date === date) &&
      (!movieId || schedule.movieId === movieId) &&
      (!cinemaId || schedule.cinemaId === cinemaId),
  )
}
export const getScheduleById = scheduleCrud.getById
export const createSchedule = scheduleCrud.create
export const updateSchedule = scheduleCrud.update
export const deleteSchedule = scheduleCrud.remove

// Promo
export const getPromos = promoCrud.list
export const getPromoByCode = async (code) => {
  if (!USE_MOCK) return getResponseData(api.get(`/promos/${encodeURIComponent(code)}`))
  const items = await promoCrud.list()
  return items.find((promo) => promo.code.toLowerCase() === String(code).toLowerCase()) || null
}
export const createPromo = promoCrud.create
export const updatePromo = promoCrud.update
export const deletePromo = promoCrud.remove
