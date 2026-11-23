import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Card, Spinner } from '../components'
import { useBooking } from '../context/useBooking'
import { getShowingDatesForBooking, getSchedules } from '../services/scheduleService'
import { getMovieById } from '../services/movieService'
import { getCinemas } from '../services/cinemaService'
import { getStudios } from '../services/studioService'
import { isBookingOpen } from '../utils/bookingRules'

const formatDate = (date) => new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
}).format(new Date(`${date}T00:00:00`))

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price)

export default function MovieSchedulePage() {
  const { id: movieId } = useParams()
  const navigate = useNavigate()
  const { selectSchedule } = useBooking()
  const [movie, setMovie] = useState(null)
  const [cinemas, setCinemas] = useState([])
  const [studios, setStudios] = useState([])
  const [schedules, setSchedules] = useState([])
  const [dates, setDates] = useState([])
  const [activeDate, setActiveDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      getMovieById(movieId),
      getCinemas(),
      getStudios(),
      getSchedules({ movieId }),
      getShowingDatesForBooking(),
    ])
      .then(([movieData, cinemaData, studioData, scheduleData, dateData]) => {
        if (!active) return
        setMovie(movieData)
        setCinemas(cinemaData)
        setStudios(studioData)
        setSchedules(scheduleData)
        setDates(dateData)
        setActiveDate(dateData[0] || '')
      })
      .catch(() => { if (active) setError('Jadwal film gagal dimuat. Silakan coba lagi.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [movieId])

  const groupedByCinema = useMemo(() => {
    const todaysSchedules = schedules.filter((schedule) => schedule.date === activeDate)
    return cinemas
      .map((cinema) => ({
        ...cinema,
        studios: studios
          .filter((studio) => studio.cinemaId === cinema.id)
          .map((studio) => ({
            ...studio,
            schedules: todaysSchedules.filter((schedule) => schedule.studioId === studio.id),
          }))
          .filter((studio) => studio.schedules.length > 0),
      }))
      .filter((cinema) => cinema.studios.length > 0)
  }, [activeDate, cinemas, schedules, studios])

  const chooseSchedule = (schedule) => {
    selectSchedule(schedule)
    navigate(`/jadwal/${schedule.id}/kursi`)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 md:px-6 md:py-10">
      {loading ? (
        <div className="grid min-h-80 place-items-center"><Spinner label="Memuat jadwal..." /></div>
      ) : error ? (
        <p role="alert" className="rounded-lg bg-red-500/10 p-4 text-red-300">{error}</p>
      ) : !movie ? (
        <div className="py-16 text-center">
          <h1 className="text-2xl font-bold">Film tidak ditemukan</h1>
          <Button className="mt-5" variant="secondary" onClick={() => navigate('/film')}>Kembali ke daftar film</Button>
        </div>
      ) : (
        <>
          <p className="text-sm text-vintage-crimson">Pilih jadwal</p>
          <h1 className="mt-1 text-2xl font-bold md:text-3xl">{movie.title}</h1>
          <p className="mt-2 text-sm text-slate-400">{movie.durationMinutes} menit <span className="mx-1">·</span> {movie.genre.join(' · ')}</p>

          <div className="mt-7 grid grid-cols-5 gap-2" role="tablist" aria-label="Tanggal tayang">
            {dates.map((date) => {
              const isActive = date === activeDate
              return (
                <button
                  key={date}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveDate(date)}
                  className={`min-h-16 rounded-xl border px-2 py-2 text-center transition sm:px-4 ${isActive ? 'border-vintage-crimson bg-vintage-crimson/15 text-vintage-crimson' : 'border-sand-border bg-soft-beige text-muted-taupe hover:border-vintage-crimson/60'}`}
                >
                  <span className="block text-xs capitalize">{date === dates[0] ? 'Hari ini' : new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(new Date(`${date}T00:00:00`))}</span>
                  <span className="mt-1 block text-sm font-semibold">{formatDate(date).split(' ').slice(1).join(' ')}</span>
                </button>
              )
            })}
          </div>

          <div className="mt-8 space-y-5">
            {groupedByCinema.length === 0 ? (
              <Card className="py-10 text-center">
                <p className="font-semibold">Belum ada jadwal tersedia</p>
                <p className="mt-2 text-sm text-slate-400">Pilih tanggal lain untuk melihat jadwal film ini.</p>
              </Card>
            ) : groupedByCinema.map((cinema) => (
              <Card key={cinema.id}>
                <div className="mb-5">
                  <h2 className="text-lg font-bold">{cinema.name}</h2>
                  <p className="mt-1 text-sm text-slate-400">{cinema.address} · {cinema.city}</p>
                </div>
                <div className="space-y-5">
                  {cinema.studios.map((studio) => (
                    <section key={studio.id} className="border-t border-cinema-700 pt-4">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">{studio.name}</h3>
                        <Badge>{studio.type}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {studio.schedules.map((schedule) => {
                          const open = isBookingOpen(schedule)
                          return (
                            <Button
                              key={schedule.id}
                              type="button"
                              variant={open ? 'secondary' : 'ghost'}
                              disabled={!open}
                              title={!open ? 'Pemesanan ditutup' : `Harga ${formatPrice(schedule.price)}`}
                              className="h-auto min-w-28 flex-col gap-1 px-4 py-2"
                              onClick={() => chooseSchedule(schedule)}
                            >
                              <span>{schedule.time}</span>
                              <span className={`text-xs ${open ? 'text-muted-taupe' : 'text-vintage-crimson'}`}>
                                {open ? formatPrice(schedule.price) : 'Pemesanan ditutup'}
                              </span>
                            </Button>
                          )
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
