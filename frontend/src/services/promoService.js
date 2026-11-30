import { promos } from '../data/promos.js'
import { createMockResourceService } from './mockResourceService.js'
import api from './api.js'
import { getResponseData, USE_MOCK } from './serviceMode.js'

const promoRepository = createMockResourceService({
  storageKey: 'bioskoin_admin_promos',
  idPrefix: 'promo',
  initialData: promos,
})

export const getPromos = () => USE_MOCK ? promoRepository.list() : getResponseData(api.get('/promos'))
export const getPromoByCode = async (code) => {
  if (!USE_MOCK) return getResponseData(api.get(`/promos/${encodeURIComponent(code)}`))
  const items = await promoRepository.list()
  return items.find((promo) => promo.code.toLowerCase() === String(code).toLowerCase()) || null
}
export const createPromo = (promo) => USE_MOCK ? promoRepository.create(promo) : getResponseData(api.post('/promos', promo))
export const updatePromo = (id, promo) => USE_MOCK ? promoRepository.update(id, promo) : getResponseData(api.patch(`/promos/${id}`, promo))
export const deletePromo = (id) => USE_MOCK ? promoRepository.remove(id) : getResponseData(api.delete(`/promos/${id}`))
