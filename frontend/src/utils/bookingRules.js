export const getScheduleStartTime = (schedule) => {
  const startTime = schedule instanceof Date
    ? schedule
    : typeof schedule === 'string'
      ? new Date(schedule)
      : schedule?.startTime
        ? new Date(schedule.startTime)
        : schedule?.date && schedule?.time
          ? new Date(`${schedule.date}T${schedule.time}:00`)
          : null

  return startTime && !Number.isNaN(startTime.getTime()) ? startTime : null
}

export const isScheduleInFuture = (schedule, now = new Date()) => {
  const startTime = getScheduleStartTime(schedule)
  return Boolean(startTime && startTime.getTime() > now.getTime())
}

export const isBookingOpen = (schedule, now = new Date()) => {
  const startTime = getScheduleStartTime(schedule)
  return Boolean(startTime && startTime.getTime() - now.getTime() >= 10 * 60 * 1000)
}

export const localDateKey = (date = new Date()) => {
  const parsed = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(parsed.getTime())) return ''
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`
}

export const getShowingDates = (start = new Date()) =>
  Array.from({ length: 5 }, (_, index) => {
    const date = new Date(start)
    date.setDate(date.getDate() + index)
    return localDateKey(date)
  })

export const isMovieCurrentlyShowing = (movie, now = new Date()) => {
  if (!movie || movie.status === 'nonaktif') return false
  if (!movie.showUntil) return true
  const today = localDateKey(now)
  return Boolean(today && today <= movie.showUntil)
}

export const isScheduleAvailableForMovie = (movie, schedule) => {
  if (!movie || !schedule || movie.status === 'nonaktif') return false
  if (!movie.showUntil || !schedule.date) return true
  return schedule.date <= movie.showUntil
}

export const getCancellationPoints = (ticketPrice) => Math.floor(Number(ticketPrice) * 0.5)
