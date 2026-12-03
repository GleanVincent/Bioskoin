import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Badge, Button, Card, Spinner } from '../components/UI'
import { useBooking } from '../context/hooks'
import { getCinemas, getMovieById, getSchedules, getShowingDatesForBooking, getStudios } from '../services/catalogService'
import { isBookingOpen, isMovieCurrentlyShowing, isScheduleAvailableForMovie } from '../utils/bookingRules'

const formatDateParts = (date) => {
  const parsed = new Date(`${date}T00:00:00`)
  return {
    dayLabel: new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(parsed),
    dayNumber: new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(parsed),
  }
}

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price)

export default function MovieSchedulePage() {
  const { id: movieId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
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

  const requestedDate = searchParams.get('date') || ''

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
        const initialDate = requestedDate && dateData.includes(requestedDate) ? requestedDate : (dateData[0] || '')
        setActiveDate(initialDate)
      })
      .catch(() => { if (active) setError('Jadwal film gagal dimuat. Silakan coba lagi.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [movieId, requestedDate])

  const movieActive = isMovieCurrentlyShowing(movie)

  const groupedByCinema = useMemo(() => {
    if (!movieActive) return []
    const todaysSchedules = schedules.filter(
      (schedule) => schedule.date === activeDate && isScheduleAvailableForMovie(movie, schedule),
    )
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
  }, [activeDate, cinemas, movie, movieActive, schedules, studios])

  const chooseDate = (date) => {
    setActiveDate(date)
    const next = new URLSearchParams(searchParams)
    next.set('date', date)
    setSearchParams(next, { replace: true })
  }

  const chooseSchedule = (schedule) => {
    selectSchedule(schedule)
    navigate(`/jadwal/${schedule.id}/kursi`)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 md:px-6 md:py-10">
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
          <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
            <div className="hidden h-[4.4rem] w-12 shrink-0 place-items-center rounded-xl border border-cinema-700 bg-cinema-900/90 text-slate-400 sm:grid" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
                <rect x="3" y="4" width="18" height="17" rx="3" />
                <path d="M8 2v4M16 2v4M3 9h18" />
              </svg>
            </div>
            <div className="grid flex-1 grid-cols-5 gap-2 sm:gap-3" role="tablist" aria-label="Tanggal tayang">
              {dates.map((date) => {
                const isActive = date === activeDate
                const { dayLabel, dayNumber } = formatDateParts(date)
                return (
                  <button
                    key={date}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => chooseDate(date)}
                    className={`min-h-[4.4rem] rounded-xl border px-2 py-2.5 text-center transition sm:px-4 ${isActive ? 'cinema-active-pill text-white' : 'border-cinema-700 bg-cinema-900/90 text-slate-400 hover:border-blue-accent/50 hover:text-slate-200'}`}
                  >
                    <span className={`block text-xs capitalize ${isActive ? 'text-blue-200' : 'text-slate-400'}`}>
                      {date === dates[0] ? 'Hari ini' : dayLabel}
                    </span>
                    <span className={`mt-1 block text-sm font-bold sm:text-base ${isActive ? 'text-white' : 'text-slate-100'}`}>
                      {dayNumber}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[21rem_1fr]">
            <aside className="space-y-5">
              <div className="flex gap-4 lg:flex-col">
                <img
                  src={movie.posterUrl}
                  alt={`Poster film ${movie.title}`}
                  className="w-28 shrink-0 rounded-2xl border border-white/10 object-cover shadow-2xl sm:w-36 lg:w-52"
                />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-300">Pilih jadwal</p>
                  <h1 className="mt-1.5 text-2xl font-bold text-white md:text-3xl">{movie.title}</h1>
                  <p className="mt-2 text-xs text-slate-400">{movie.rating} · {movie.durationMinutes} menit · {movie.genre.join(' · ')}</p>
                  <p className="mt-3 text-sm leading-6 text-slate-300">{movie.synopsis}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-4 text-left">
                <div>
                  <p className="text-[11px] text-slate-500">Rating</p>
                  <p className="mt-0.5 text-sm font-bold text-white">{movie.rating}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Durasi</p>
                  <p className="mt-0.5 text-sm font-bold text-white">{movie.durationMinutes} mnt</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Bioskop</p>
                  <p className="mt-0.5 text-sm font-bold text-white">{groupedByCinema.length}</p>
                </div>
              </div>
            </aside>

            <div className="space-y-5 lg:border-l lg:border-white/[0.08] lg:pl-8">
              {groupedByCinema.length === 0 ? (
                <Card className="py-12 text-center">
                  <p className="font-semibold text-white">
                    {movieActive ? 'Belum ada jadwal tersedia' : 'Masa tayang film telah berakhir'}
                  </p>
                  <p className="mt-2 text-sm text-slate-400">
                    {movieActive ? 'Pilih tanggal lain untuk melihat jadwal film ini.' : 'Film ini sudah tidak tersedia untuk pemesanan tiket.'}
                  </p>
                </Card>
              ) : groupedByCinema.map((cinema) => (
                <Card key={cinema.id} className="border-white/[0.07]">
                  <div className="mb-5">
                    <h2 className="text-lg font-bold text-white">{cinema.name}</h2>
                    <p className="mt-1 text-sm text-slate-400">{cinema.address} · {cinema.city}</p>
                  </div>
                  <div className="space-y-5">
                    {cinema.studios.map((studio) => (
                      <section key={studio.id} className="border-t border-white/[0.07] pt-4">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-slate-100">{studio.name}</h3>
                          <Badge tone="blue">{studio.type}</Badge>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          {studio.schedules.map((schedule) => {
                            const open = isBookingOpen(schedule)
                            return (
                              <Button
                                key={schedule.id}
                                type="button"
                                variant={open ? 'secondary' : 'ghost'}
                                disabled={!open}
                                title={!open ? 'Pemesanan ditutup' : `Harga ${formatPrice(schedule.price)}`}
                                className={`h-auto min-w-32 flex-col gap-1 px-4 py-2.5 ${open ? 'border-cinema-700 bg-cinema-950/70 hover:border-blue-accent hover:bg-blue-950/60 hover:shadow-[0_0_18px_rgba(46,150,243,0.2)]' : 'border border-cinema-700/60 bg-cinema-950/50'}`}
                                onClick={() => chooseSchedule(schedule)}
                              >
                                <span className={`text-base font-bold ${open ? 'text-white' : 'text-slate-400'}`}>{schedule.time}</span>
                                <span className={`text-xs font-normal ${open ? 'text-slate-400' : 'text-red-300'}`}>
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
          </div>
        </>
      )}
    </div>
  )
}
