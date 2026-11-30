import { cinemas } from '../data/cinemas.js'
import { createMockResourceService } from './mockResourceService.js'
import api from './api.js'
import { getResponseData, USE_MOCK } from './serviceMode.js'

const cinemaRepository = createMockResourceService({
  storageKey: 'bioskoin_admin_cinemas',
  idPrefix: 'cinema',
  initialData: cinemas,
})

export const getCinemas = () => USE_MOCK ? cinemaRepository.list() : getResponseData(api.get('/cinemas'))
export const getCinemaById = (id) => USE_MOCK ? cinemaRepository.getById(id) : getResponseData(api.get(`/cinemas/${id}`))
export const createCinema = (cinema) => USE_MOCK ? cinemaRepository.create(cinema) : getResponseData(api.post('/cinemas', cinema))
export const updateCinema = (id, cinema) => USE_MOCK ? cinemaRepository.update(id, cinema) : getResponseData(api.patch(`/cinemas/${id}`, cinema))
export const deleteCinema = (id) => USE_MOCK ? cinemaRepository.remove(id) : getResponseData(api.delete(`/cinemas/${id}`))
