import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Modal, Spinner } from '../components/UI'
import { useBooking } from '../context/hooks'
import { createMoviePosterPlaceholder } from '../utils/posterPlaceholder'
import { getBookedSeats } from '../services/bookingService'
import {
  getCinemaById,
  getMovieById,
  getScheduleById,
  getSchedules,
  getShowingDatesForBooking,
  getStudioById,
  getStudios,
} from '../services/catalogService'
import { isBookingOpen, isMovieCurrentlyShowing, isScheduleAvailableForMovie } from '../utils/bookingRules'

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price)

const formatDateParts = (date) => {
  const parsed = new Date(`${date}T00:00:00`)
  return {
    dayLabel: new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(parsed),
    dayNumber: new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(parsed),
  }
}

export default function SeatSelectionPage() {
  const { id: scheduleId } = useParams()
  const navigate = useNavigate()
  const {
    schedule: currentSchedule,
    seats,
    selectionError,
    subtotal,
    selectSchedule,
    toggleSeat,
  } = useBooking()
  const [result, setResult] = useState({ id: null, details: null, error: '' })
  const [trailerOpen, setTrailerOpen] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([getScheduleById(scheduleId)])
      .then(async ([scheduleData]) => {
        if (!scheduleData) {
          if (active) setResult({ id: scheduleId, details: null, error: '' })
          return
        }
        const [studio, cinema, movie, bookedSeats, movieSchedules, studios, dates] = await Promise.all([
          getStudioById(scheduleData.studioId),
          getCinemaById(scheduleData.cinemaId),
          getMovieById(scheduleData.movieId),
          getBookedSeats(scheduleId),
          getSchedules({ movieId: scheduleData.movieId }),
          getStudios(),
          getShowingDatesForBooking(),
        ])
        if (!active) return
        setResult({
          id: scheduleId,
          details: {
            schedule: scheduleData,
            studio,
            cinema,
            movie,
            bookedSeats,
            movieSchedules,
            studios,
            dates,
          },
          error: '',
        })
      })
      .catch(() => {
        if (active) setResult({ id: scheduleId, details: null, error: 'Denah kursi gagal dimuat. Silakan coba lagi.' })
      })
    return () => { active = false }
  }, [scheduleId])

  const loading = result.id !== scheduleId
  const details = result.id === scheduleId ? result.details : null
  const error = result.id === scheduleId ? result.error : ''

  useEffect(() => {
    if (details?.schedule && currentSchedule?.id !== details.schedule.id) {
      selectSchedule(details.schedule)
    }
  }, [currentSchedule?.id, details, selectSchedule])

  const selectedSeatSet = useMemo(() => new Set(seats), [seats])

  if (loading) {
    return <div className="grid min-h-80 place-items-center"><Spinner label="Memuat denah kursi..." /></div>
  }

  if (error || !details?.schedule || !details.studio || !details.movie) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p role={error ? 'alert' : undefined} className={error ? 'text-red-300' : 'text-slate-300'}>
          {error || 'Jadwal tidak ditemukan.'}
        </p>
        <Button variant="secondary" className="mt-5" onClick={() => navigate('/film')}>Kembali ke daftar film</Button>
      </div>
    )
  }

  const { schedule, studio, cinema, movie, bookedSeats, movieSchedules, studios, dates } = details
  const movieBookable = isMovieCurrentlyShowing(movie) && isScheduleAvailableForMovie(movie, schedule)
  const sameDaySchedules = movieSchedules.filter((item) => item.date === schedule.date && isScheduleAvailableForMovie(movie, item))
  const rowCount = Math.min(26, Math.max(1, Number(studio.rows) || 8))
  const colCount = Math.min(30, Math.max(1, Number(studio.seatsPerRow) || 10))
  const rows = Array.from({ length: rowCount }, (_, index) => String.fromCharCode(65 + index))
  const columns = Array.from({ length: colCount }, (_, index) => index + 1)
  const posterSrc = movie.posterUrl || createMoviePosterPlaceholder(movie.title)

  const handleDateClick = (date) => {
    if (date === schedule.date) return
    const openMatch = movieSchedules.find((item) => item.date === date && isBookingOpen(item))
    if (openMatch) {
      navigate(`/jadwal/${openMatch.id}/kursi`)
    } else {
      navigate(`/film/${movie.id}/jadwal?date=${encodeURIComponent(date)}`)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 md:px-6 md:py-6">
      <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => navigate(`/film/${movie.id}/jadwal?date=${encodeURIComponent(schedule.date)}`)}
          title="Lihat semua jadwal"
          aria-label="Lihat semua jadwal"
          className="hidden h-16 w-12 shrink-0 place-items-center rounded-xl border border-cinema-700 bg-cinema-900/90 text-slate-400 transition hover:border-blue-accent/60 hover:text-white sm:grid"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
            <rect x="3" y="4" width="18" height="17" rx="3" />
            <path d="M8 2v4M16 2v4M3 9h18" />
          </svg>
        </button>
        <div className="grid flex-1 grid-cols-5 gap-2 sm:gap-3" role="tablist" aria-label="Tanggal tayang">
          {dates.map((date) => {
            const isActive = date === schedule.date
            const { dayLabel, dayNumber } = formatDateParts(date)
            return (
              <button
                key={date}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleDateClick(date)}
                className={`min-h-16 rounded-xl border px-2 py-2 text-center transition sm:px-4 ${isActive ? 'cinema-active-pill text-white' : 'border-cinema-700 bg-cinema-900/90 text-slate-400 hover:border-blue-accent/50 hover:text-slate-200'}`}
              >
                <span className={`block text-xs capitalize ${isActive ? 'text-blue-200' : 'text-slate-400'}`}>
                  {date === dates[0] ? 'Hari ini' : dayLabel}
                </span>
                <span className={`mt-0.5 block text-sm font-bold sm:text-base ${isActive ? 'text-white' : 'text-slate-100'}`}>
                  {dayNumber}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-6 grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:items-start">
        <div className="space-y-5">
          <section className="flex flex-col gap-5 sm:flex-row">
            <div className="relative mx-auto w-32 shrink-0 sm:mx-0 sm:w-36">
              <img
                src={posterSrc}
                alt={`Poster film ${movie.title}`}
                className="aspect-[2/3] w-full rounded-2xl border border-white/10 object-cover shadow-2xl shadow-black/60"
              />
              {movie.trailerKey ? (
                <button
                  type="button"
                  onClick={() => setTrailerOpen(true)}
                  aria-label="Putar trailer YouTube"
                  title="Tonton trailer"
                  className="absolute -bottom-3 left-1/2 grid h-9 w-9 -translate-x-1/2 place-items-center rounded-full bg-blue-accent text-white shadow-[0_0_18px_rgba(46,150,243,0.7)] transition hover:scale-105 hover:bg-blue-400"
                >
                  <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </button>
              ) : (
                <span className="absolute -bottom-2.5 left-1/2 grid h-8 min-w-8 -translate-x-1/2 place-items-center rounded-full bg-blue-accent px-2 text-[11px] font-bold text-white shadow-[0_0_16px_rgba(46,150,243,0.65)]">
                  {typeof movie.rating === 'number' ? `★ ${movie.rating}` : movie.rating}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 pt-0.5">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{movie.title}</h1>
              <p className="mt-1 text-sm text-slate-400">
                {movie.genre.join(' · ')} <span className="mx-1">·</span> {movie.durationMinutes} menit
              </p>
              <p className="mt-2.5 text-sm leading-6 text-slate-300">{movie.synopsis}</p>

              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                <div>
                  <p className="text-[11px] text-slate-500">Bioskop</p>
                  <p className="mt-0.5 text-sm font-semibold text-white">{cinema?.name}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Studio</p>
                  <p className="mt-0.5 text-sm font-semibold text-white">{studio.name} ({studio.type})</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Harga</p>
                  <p className="mt-0.5 text-sm font-semibold text-white">{formatPrice(schedule.price)}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="border-t border-white/[0.08] pt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 text-xs font-medium text-slate-400">
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.8" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" strokeLinecap="round" />
                </svg>
                Jam Tayang
              </p>
              <button type="button" onClick={() => navigate(`/film/${movie.id}/jadwal?date=${encodeURIComponent(schedule.date)}`)} className="text-xs font-medium text-blue-300 transition hover:text-blue-200">
                Ganti bioskop / jadwal →
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {sameDaySchedules.map((item) => {
                const isSelectedTime = item.id === schedule.id
                const open = isBookingOpen(item)
                const itemStudio = studios.find((entry) => entry.id === item.studioId)
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!open || isSelectedTime}
                    onClick={() => navigate(`/jadwal/${item.id}/kursi`)}
                    className={`min-w-28 rounded-xl border px-4 py-2.5 text-left transition ${isSelectedTime
                      ? 'cinema-active-pill text-white'
                      : open
                        ? 'border-cinema-700 bg-cinema-900/90 text-slate-200 hover:border-blue-accent/60 hover:bg-blue-950/40'
                        : 'cursor-not-allowed border-cinema-700/50 bg-cinema-950/50 text-slate-500 opacity-60'
                      }`}
                  >
                    <span className="block text-sm font-bold text-white">{item.time}</span>
                    <span className={`mt-0.5 block text-[11px] ${isSelectedTime ? 'text-blue-200' : 'text-slate-400'}`}>
                      {open ? (itemStudio?.name || formatPrice(item.price)) : 'Ditutup'}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="border-t border-white/[0.08] pt-4">
            <div className="flex items-center justify-between">
              <p className="inline-flex items-center gap-2 text-xs font-medium text-slate-400">
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.8" aria-hidden="true">
                  <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" />
                </svg>
                Tiket Dipilih
              </p>
              <Badge tone={seats.length ? 'blue' : 'neutral'}>{seats.length}/6</Badge>
            </div>

            {seats.length > 0 ? (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label={`Kursi dipilih: ${seats.join(', ')}`}>
                {seats.map((seat) => {
                  const rowLetter = seat[0]
                  const seatNumber = seat.slice(1).padStart(2, '0')
                  return (
                    <div
                      key={seat}
                      className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-cinema-900/90 px-3.5 py-2 shadow-sm"
                    >
                      <div className="flex items-baseline gap-1.5 text-sm">
                        <span className="font-bold text-white">{rowLetter}</span>
                        <span className="text-[11px] text-slate-500">baris</span>
                        <span className="font-bold text-white">{seatNumber}</span>
                        <span className="text-[11px] text-slate-500">kursi</span>
                      </div>
                      <div className="flex items-center gap-2.5 border-l border-white/[0.08] pl-3">
                        <span className="text-xs font-medium text-slate-300">{formatPrice(schedule.price)}</span>
                        <button
                          type="button"
                          onClick={() => toggleSeat(seat)}
                          aria-label={`Hapus kursi ${seat}`}
                          className="text-sm text-slate-400 transition hover:text-white"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-cinema-700 bg-cinema-900/40 px-4 py-3.5 text-center text-sm text-slate-400">
                Belum ada kursi dipilih. Klik kursi berwarna biru tua pada denah.
              </div>
            )}

            {!movieBookable && (
              <p role="alert" className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
                Film sudah tidak tayang untuk jadwal ini.
              </p>
            )}
            {selectionError && <p role="alert" className="mt-3 text-sm text-red-300">{selectionError}</p>}
          </section>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-4">
            <div className="flex items-baseline gap-2.5">
              <span className="text-sm text-slate-400">Total</span>
              <span className="text-slate-500">—</span>
              <span className="text-2xl font-bold text-white">{formatPrice(subtotal)}</span>
            </div>
            <Button
              shape="pill"
              className="min-w-44 shadow-[0_0_24px_rgba(46,150,243,0.35)]"
              disabled={seats.length === 0 || !movieBookable}
              onClick={() => navigate('/checkout')}
            >
              Lanjut ke Checkout
            </Button>
          </div>
        </div>

        <section className="min-w-0 lg:border-l lg:border-white/[0.08] lg:pl-10">
          <div className="mx-auto mb-8 max-w-md text-center">
            <div className="relative mx-auto w-full">
              <svg viewBox="0 0 420 38" className="w-full overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="screenArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#2E96F3" stopOpacity="0.08" />
                    <stop offset="18%" stopColor="#38A5FF" stopOpacity="0.88" />
                    <stop offset="50%" stopColor="#7CC4FF" stopOpacity="1" />
                    <stop offset="82%" stopColor="#38A5FF" stopOpacity="0.88" />
                    <stop offset="100%" stopColor="#2E96F3" stopOpacity="0.08" />
                  </linearGradient>
                  <linearGradient id="screenGlowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#2E96F3" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#2E96F3" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M 10 26 Q 210 2 410 26 L 396 38 Q 210 16 24 38 Z"
                  fill="url(#screenGlowGrad)"
                />
                <path
                  d="M 10 26 Q 210 2 410 26"
                  fill="none"
                  stroke="url(#screenArcGrad)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  style={{ filter: 'drop-shadow(0 2px 12px rgba(46, 150, 243, 0.75))' }}
                />
              </svg>
              <p className="mt-1 text-center text-xs font-medium tracking-[0.55em] text-slate-400">LAYAR</p>
            </div>
          </div>

          <div className="overflow-x-auto pb-2" aria-label="Denah kursi, geser untuk melihat semua kursi">
            <div className="mx-auto w-max">
              <div
                className="grid gap-x-1.5 gap-y-2.5 sm:gap-x-2"
                style={{ gridTemplateColumns: `1.6rem repeat(${colCount}, minmax(2rem, 2.45rem)) 1.6rem` }}
              >
                {rows.map((row) => (
                  <div key={row} className="contents">
                    <span className="grid place-items-center text-xs font-semibold text-slate-400">{row}</span>
                    {columns.map((column) => {
                      const seatId = `${row}${column}`
                      const booked = bookedSeats.includes(seatId)
                      const selected = selectedSeatSet.has(seatId)
                      const stateClass = booked
                        ? 'cursor-not-allowed border border-white/[0.04] border-b-[3px] border-b-[#0D131B] bg-seat-booked text-slate-600'
                        : selected
                          ? 'border border-blue-200/70 border-b-[3px] border-b-[#1974C9] bg-seat-selected font-bold text-white shadow-[0_0_14px_rgba(46,150,243,0.55)]'
                          : 'border border-blue-800/70 border-b-[3px] border-b-[#0F2442] bg-seat-available text-blue-100 hover:border-blue-400/70 hover:bg-seat-available-hover hover:text-white'
                      const status = booked ? 'Terisi' : selected ? 'Dipilih' : 'Tersedia'
                      return (
                        <button
                          key={seatId}
                          type="button"
                          disabled={booked}
                          aria-label={`Kursi ${seatId}, ${status}`}
                          aria-pressed={selected}
                          onClick={() => toggleSeat(seatId)}
                          className={`h-8 min-w-7 rounded-t-lg rounded-b-sm text-[11px] font-medium transition sm:h-9 sm:text-xs ${stateClass}`}
                        >
                          {column}
                        </button>
                      )
                    })}
                    <span className="grid place-items-center text-xs font-semibold text-slate-400" aria-hidden="true">{row}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-x-7 gap-y-2 border-t border-white/[0.08] pt-5 text-xs text-slate-400">
            <span className="inline-flex items-center gap-2"><i className="h-4 w-3.5 rounded-t-md rounded-b-sm border-b-2 border-b-[#1974C9] bg-seat-selected shadow-[0_0_8px_rgba(46,150,243,0.6)]" />Dipilih</span>
            <span className="inline-flex items-center gap-2"><i className="h-4 w-3.5 rounded-t-md rounded-b-sm border border-blue-800/70 border-b-2 border-b-[#0F2442] bg-seat-available" />Tersedia</span>
            <span className="inline-flex items-center gap-2"><i className="h-4 w-3.5 rounded-t-md rounded-b-sm border border-white/[0.05] border-b-2 border-b-[#0D131B] bg-seat-booked" />Terisi</span>
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">Geser denah ke samping jika sebagian kursi tidak terlihat.</p>
        </section>
      </div>

      <Modal open={trailerOpen} onClose={() => setTrailerOpen(false)} title={`Trailer — ${movie.title}`}>
        {movie.trailerKey && (
          <div className="aspect-video overflow-hidden rounded-xl bg-black">
            <iframe
              title={`Trailer ${movie.title}`}
              src={`https://www.youtube.com/embed/${movie.trailerKey}?autoplay=1`}
              className="h-full w-full"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
      </Modal>
    </div>
  )
}
