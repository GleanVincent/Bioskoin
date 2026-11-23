import { schedules, getShowingDates } from '../data/schedules.js'
import { createMockResourceService } from './mockResourceService.js'
import api from './api.js'
import { getResponseData, USE_MOCK } from './serviceMode.js'

const scheduleRepository = createMockResourceService({
  storageKey: 'bioskoin_admin_schedules',
  idPrefix: 'schedule',
  initialData: schedules,
})

export const getShowingDatesForBooking = () => Promise.resolve(getShowingDates())
export const getSchedules = async ({ date, movieId, cinemaId } = {}) => {
  if (!USE_MOCK) {
    return getResponseData(api.get('/schedules', { params: { date, movieId, cinemaId } }))
  }
  const items = await scheduleRepository.list()
  return items.filter((schedule) =>
      (!date || schedule.date === date) &&
      (!movieId || schedule.movieId === movieId) &&
      (!cinemaId || schedule.cinemaId === cinemaId),
  )
}
export const getScheduleById = (id) => USE_MOCK ? scheduleRepository.getById(id) : getResponseData(api.get(`/schedules/${id}`))
export const createSchedule = (schedule) => USE_MOCK ? scheduleRepository.create(schedule) : getResponseData(api.post('/schedules', schedule))
export const updateSchedule = (id, schedule) => USE_MOCK ? scheduleRepository.update(id, schedule) : getResponseData(api.patch(`/schedules/${id}`, schedule))
export const deleteSchedule = (id) => USE_MOCK ? scheduleRepository.remove(id) : getResponseData(api.delete(`/schedules/${id}`))
