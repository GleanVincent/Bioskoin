const toDateKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const getShowingDates = (start = new Date()) =>
  Array.from({ length: 5 }, (_, index) => {
    const date = new Date(start)
    date.setDate(date.getDate() + index)
    return toDateKey(date)
  })

const dates = getShowingDates()

export const schedules = [
  { id: 'schedule-1', movieId: 'movie-1', cinemaId: 'cinema-1', studioId: 'studio-1', date: dates[0], time: '13:30', price: 50000 },
  { id: 'schedule-2', movieId: 'movie-1', cinemaId: 'cinema-1', studioId: 'studio-2', date: dates[0], time: '19:30', price: 80000 },
  { id: 'schedule-3', movieId: 'movie-2', cinemaId: 'cinema-1', studioId: 'studio-1', date: dates[1], time: '16:00', price: 55000 },
  { id: 'schedule-4', movieId: 'movie-2', cinemaId: 'cinema-2', studioId: 'studio-3', date: dates[2], time: '20:00', price: 60000 },
  { id: 'schedule-5', movieId: 'movie-3', cinemaId: 'cinema-2', studioId: 'studio-3', date: dates[3], time: '21:15', price: 60000 },
]
