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

export const getCancellationPoints = (ticketPrice) => Math.floor(Number(ticketPrice) * 0.5)
