import { movies } from '../data/movies.js'
import { createMockResourceService } from './mockResourceService.js'
import api from './api.js'
import { getResponseData, USE_MOCK } from './serviceMode.js'

const movieRepository = createMockResourceService({
  storageKey: 'bioskoin_admin_movies',
  idPrefix: 'movie',
  initialData: movies,
})

export const getMovies = async (params) => {
  if (USE_MOCK) return movieRepository.list()
  const result = await getResponseData(api.get('/movies', { params }))
  return Array.isArray(result) ? result : result.items
}
export const getMovieById = (id) => USE_MOCK ? movieRepository.getById(id) : getResponseData(api.get(`/movies/${id}`))
export const createMovie = (movie) => USE_MOCK ? movieRepository.create(movie) : getResponseData(api.post('/movies', movie))
export const updateMovie = (id, movie) => USE_MOCK ? movieRepository.update(id, movie) : getResponseData(api.patch(`/movies/${id}`, movie))
export const deleteMovie = (id) => USE_MOCK ? movieRepository.remove(id) : getResponseData(api.delete(`/movies/${id}`))
