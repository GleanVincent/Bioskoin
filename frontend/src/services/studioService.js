import { studios } from '../data/studios.js'
import { createMockResourceService } from './mockResourceService.js'
import api from './api.js'
import { getResponseData, USE_MOCK } from './serviceMode.js'

const studioRepository = createMockResourceService({
  storageKey: 'bioskoin_admin_studios',
  idPrefix: 'studio',
  initialData: studios,
})

export const getStudios = async (cinemaId) => {
  if (!USE_MOCK) {
    const params = cinemaId ? { cinemaId } : undefined
    return getResponseData(api.get('/studios', { params }))
  }
  const items = await studioRepository.list()
  return cinemaId ? items.filter((studio) => studio.cinemaId === cinemaId) : items
}
export const getStudioById = (id) => USE_MOCK ? studioRepository.getById(id) : getResponseData(api.get(`/studios/${id}`))
export const createStudio = (studio) => USE_MOCK ? studioRepository.create(studio) : getResponseData(api.post('/studios', studio))
export const updateStudio = (id, studio) => USE_MOCK ? studioRepository.update(id, studio) : getResponseData(api.patch(`/studios/${id}`, studio))
export const deleteStudio = (id) => USE_MOCK ? studioRepository.remove(id) : getResponseData(api.delete(`/studios/${id}`))
