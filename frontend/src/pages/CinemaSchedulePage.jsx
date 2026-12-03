import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, Spinner } from '../components/UI'
import { useBooking } from '../context/hooks'
import { getCinemas, getMovies, getSchedules } from '../services/catalogService'
import { isBookingOpen, isMovieCurrentlyShowing, isScheduleAvailableForMovie } from '../utils/bookingRules'

const formatDate = (date) =>
  new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${date}T00:00:00`))

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price)

export default function CinemaSchedulePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { selectSchedule } = useBooking()
  const [movies, setMovies] = useState([])
  const [cinemas, setCinemas] = useState([])
  const [schedules, setSchedules] = useState([])
  const [cinemaId, setCinemaId] = useState('')
  const [selectedSchedule, setSelectedSchedule] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const movieId = searchParams.get('film') || ''

  useEffect(() => {
    let active = true
    Promise.all([getMovies(), getCinemas(), getSchedules({ includeTmdb: true })])
      .then(([movieData, cinemaData, scheduleData]) => {
        if (!active) return
        setMovies(movieData)
        setCinemas(cinemaData)
        setSchedules(scheduleData)
        setCinemaId(cinemaData[0]?.id || '')
      })
      .catch(() => { if (active) setError('Pilihan bioskop dan jadwal gagal dimuat.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const activeMovies = useMemo(
    () => movies.filter((movie) => isMovieCurrentlyShowing(movie)),
    [movies],
  )
  const selectedMovie = activeMovies.find((movie) => movie.id === movieId)
  const availableSchedules = useMemo(
    () => schedules.filter((schedule) => {
      const scheduleMovie = activeMovies.find((item) => item.id === schedule.movieId)
      return (
        scheduleMovie &&
        isScheduleAvailableForMovie(scheduleMovie, schedule) &&
        (!movieId || schedule.movieId === movieId) &&
        (!cinemaId || schedule.cinemaId === cinemaId)
      )
    }),
    [activeMovies, cinemaId, movieId, schedules],
  )

  const groupedSchedules = useMemo(
    () => availableSchedules.reduce((groups, schedule) => {
      groups[schedule.date] = [...(groups[schedule.date] || []), schedule]
      return groups
    }, {}),
    [availableSchedules],
  )

  const changeMovie = (nextMovieId) => {
    const next = new URLSearchParams(searchParams)
    if (nextMovieId) next.set('film', nextMovieId)
    else next.delete('film')
    setSearchParams(next, { replace: true })
    setSelectedSchedule('')
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 md:px-6 md:py-10">
      <p className="text-sm text-blue-300">Pesan tiket</p>
      <h1 className="mt-1 text-2xl font-bold md:text-3xl">Pilih Bioskop & Jadwal</h1>

      {loading ? (
        <div className="grid min-h-72 place-items-center"><Spinner label="Memuat pilihan..." /></div>
      ) : error ? (
        <p role="alert" className="mt-6 rounded-lg bg-red-500/10 p-4 text-red-300">{error}</p>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-slate-400">
              Film
              <select value={movieId} onChange={(event) => changeMovie(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-cinema-700 bg-cinema-950/75 px-3 text-slate-100 focus:border-blue-accent focus:outline-none">
                <option value="">Semua film</option>
                {activeMovies.map((movie) => <option key={movie.id} value={movie.id}>{movie.title}</option>)}
              </select>
            </label>
            <label className="text-sm text-slate-400">
              Bioskop
              <select value={cinemaId} onChange={(event) => { setCinemaId(event.target.value); setSelectedSchedule('') }} className="mt-2 h-11 w-full rounded-xl border border-cinema-700 bg-cinema-950/75 px-3 text-slate-100 focus:border-blue-accent focus:outline-none">
                {cinemas.map((cinema) => <option key={cinema.id} value={cinema.id}>{cinema.name} — {cinema.city}</option>)}
              </select>
            </label>
          </div>

          {selectedMovie && <p className="mt-6 text-slate-300">Jadwal untuk <strong>{selectedMovie.title}</strong></p>}

          {Object.keys(groupedSchedules).length === 0 ? (
            <Card className="mt-6 text-center text-slate-400">Belum ada jadwal untuk pilihan film dan bioskop ini.</Card>
          ) : (
            <div className="mt-6 space-y-6">
              {Object.entries(groupedSchedules).sort(([first], [second]) => first.localeCompare(second)).map(([date, dailySchedules]) => (
                <section key={date}>
                  <h2 className="mb-3 font-semibold">{formatDate(date)}</h2>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {dailySchedules.map((schedule) => {
                      const movie = movies.find((item) => item.id === schedule.movieId)
                      const selected = schedule.id === selectedSchedule
                      const open = isBookingOpen(schedule)
                      return (
                        <Card key={schedule.id} className={`p-4 transition ${selected ? 'cinema-active-pill' : ''}`}>
                          <p className="font-semibold">{movie?.title || schedule.movie?.title || 'Film'}</p>
                          <p className="mt-1 text-sm text-slate-400">
                            {cinemas.find((item) => item.id === schedule.cinemaId)?.name}
                            {schedule.studio?.name ? ` · ${schedule.studio.name}` : ''}
                          </p>
                          <div className="mt-4 flex items-center justify-between gap-3">
                            <span className="text-lg font-bold">{schedule.time}</span>
                            <span className="text-sm text-slate-400">{formatPrice(schedule.price)}</span>
                          </div>
                          <Button
                            variant={selected ? 'primary' : 'secondary'}
                            size="sm"
                            disabled={!open}
                            className="mt-4 w-full"
                            onClick={() => {
                              setSelectedSchedule(schedule.id)
                              selectSchedule(schedule)
                              navigate(`/jadwal/${schedule.id}/kursi`)
                            }}
                          >
                            {!open ? 'Pemesanan ditutup' : 'Pilih kursi'}
                          </Button>
                        </Card>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
