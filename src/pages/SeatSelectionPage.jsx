import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Card, Spinner } from '../components'
import { useBooking } from '../context/useBooking'
import { getScheduleById } from '../services/scheduleService'
import { getStudioById } from '../services/studioService'
import { getCinemaById } from '../services/cinemaService'
import { getMovieById } from '../services/movieService'
import { getBookedSeats } from '../services/bookingService'

const rows = 'ABCDEFGH'.split('')
const columns = Array.from({ length: 10 }, (_, index) => index + 1)
const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price)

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
  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getScheduleById(scheduleId)])
      .then(async ([scheduleData]) => {
        if (!scheduleData) {
          if (active) setDetails(null)
          return
        }
        const [studio, cinema, movie, bookedSeats] = await Promise.all([
          getStudioById(scheduleData.studioId),
          getCinemaById(scheduleData.cinemaId),
          getMovieById(scheduleData.movieId),
          getBookedSeats(scheduleId),
        ])
        if (!active) return
        setDetails({ schedule: scheduleData, studio, cinema, movie, bookedSeats })
      })
      .catch(() => { if (active) setError('Denah kursi gagal dimuat. Silakan coba lagi.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [scheduleId])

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

  const { schedule, studio, cinema, movie, bookedSeats } = details
  const seatNames = seats.join(', ')

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 md:px-6 md:py-10">
      <p className="text-sm text-blue-300">Pilih kursi</p>
      <h1 className="mt-1 text-2xl font-bold md:text-3xl">{movie.title}</h1>
      <p className="mt-2 text-sm text-slate-400">{cinema?.name} · {studio.name} · {schedule.date} · {schedule.time}</p>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_19rem]">
        <Card className="min-w-0 overflow-hidden p-4 sm:p-6">
          <div className="mx-auto mb-8 max-w-md">
            <div className="h-1 rounded-full bg-gradient-to-r from-transparent via-vintage-crimson to-transparent shadow-[0_0_18px_2px_rgba(166,58,51,0.28)]" />
            <p className="mt-2 text-center text-xs tracking-[0.5em] text-slate-500">LAYAR</p>
          </div>

          <div className="overflow-x-auto pb-2" aria-label="Denah kursi, geser untuk melihat semua kursi">
            <div className="mx-auto w-max min-w-full">
              <div className="grid grid-cols-[1.5rem_repeat(10,minmax(1.75rem,2rem))] gap-1.5 sm:grid-cols-[2rem_repeat(10,minmax(2rem,2.4rem))] sm:gap-2">
                <span aria-hidden="true" />
                {columns.map((column) => <span key={column} className="pb-1 text-center text-[10px] text-slate-500">{column}</span>)}

                {rows.map((row) => (
                  <div key={row} className="contents">
                    <span className="grid place-items-center text-xs font-semibold text-slate-400">{row}</span>
                    {columns.map((column) => {
                      const seatId = `${row}${column}`
                      const booked = bookedSeats.includes(seatId)
                      const selected = selectedSeatSet.has(seatId)
                      const stateClass = booked
                        ? 'cursor-not-allowed bg-sand-border text-muted-taupe'
                        : selected
                          ? 'bg-vintage-crimson text-vintage-cream ring-2 ring-vintage-crimson/40'
                          : 'bg-muted-taupe text-vintage-cream hover:bg-taupe-hover'
                      const status = booked ? 'Terisi' : selected ? 'Dipilih' : 'Tersedia'
                      return (
                        <button
                          key={seatId}
                          type="button"
                          disabled={booked}
                          aria-label={`Kursi ${seatId}, ${status}`}
                          aria-pressed={selected}
                          onClick={() => toggleSeat(seatId)}
                          className={`h-8 min-w-7 rounded-t-md rounded-b-sm text-[10px] transition sm:h-9 sm:text-xs ${stateClass}`}
                        >
                          {seatId}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-cinema-700 pt-5 text-xs text-slate-400">
            <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-muted-taupe" />Tersedia</span>
            <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-vintage-crimson" />Dipilih</span>
            <span className="inline-flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-sand-border" />Terisi</span>
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">Geser denah ke samping jika sebagian kursi tidak terlihat.</p>
        </Card>

        <Card className="h-fit lg:sticky lg:top-24">
          <h2 className="text-lg font-bold">Ringkasan Pesanan</h2>
          <div className="mt-4 border-b border-cinema-700 pb-4">
            <p className="font-medium">{movie.title}</p>
            <p className="mt-1 text-sm text-slate-400">{studio.name} · {schedule.time}</p>
          </div>

          <div className="py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Kursi dipilih</span>
              <Badge tone={seats.length ? 'blue' : 'neutral'}>{seats.length}/6</Badge>
            </div>
            <p className="mt-2 min-h-5 break-words text-sm text-slate-200">{seatNames || 'Belum ada kursi dipilih'}</p>
          </div>

          {selectionError && <p role="alert" className="mb-3 text-sm text-red-300">{selectionError}</p>}

          <div className="flex justify-between border-t border-cinema-700 pt-4 text-sm">
            <span className="text-slate-400">Harga per kursi</span>
            <span>{formatPrice(schedule.price)}</span>
          </div>
          <div className="mt-3 flex justify-between text-base font-bold">
            <span>Subtotal</span>
            <span className="text-blue-300">{formatPrice(subtotal)}</span>
          </div>
          <Button
            className="mt-5 w-full"
            disabled={seats.length === 0}
            onClick={() => navigate('/checkout')}
          >
            Lanjut ke Checkout
          </Button>
          <button type="button" onClick={() => navigate(`/film/${movie.id}/jadwal`)} className="mt-3 w-full text-center text-sm text-slate-400 hover:text-white">
            Ganti jadwal
          </button>
        </Card>
      </div>
    </div>
  )
}
