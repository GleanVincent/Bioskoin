import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Button, Card, Spinner } from '../components/UI'
import { getBookingByCode } from '../services/bookingService'

const qrPattern = [
  '11111010111',
  '10001010101',
  '10101011101',
  '10001000101',
  '11111010111',
  '00100101000',
  '11010110101',
  '10100101110',
  '11101010011',
  '10010101101',
  '11101111011',
]

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price)

export default function TicketPage() {
  const { code } = useParams()
  const location = useLocation()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getBookingByCode(code)
      .then((data) => { if (active) setBooking(data) })
      .catch(() => { if (active) setError('E-ticket gagal dimuat.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [code])

  const downloadTicket = () => {
    const ticketText = [
      'BIOSKOIN — E-TICKET (SIMULASI)',
      `Kode tiket: ${booking.code}`,
      `Film: ${booking.movie.title}`,
      `Bioskop: ${booking.cinema.name}`,
      `Studio: ${booking.studio.name}`,
      `Jadwal: ${booking.schedule.date} ${booking.schedule.time}`,
      `Kursi: ${booking.seats.join(', ')}`,
      `Status: ${booking.status}`,
    ].join('\n')
    const file = new Blob([ticketText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `bioskoin-${booking.code}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return <div className="grid min-h-80 place-items-center"><Spinner label="Memuat e-ticket..." /></div>
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">{error ? 'E-ticket tidak dapat dimuat' : 'Tiket tidak ditemukan'}</h1>
        {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}
        <Link to="/"><Button className="mt-5">Kembali ke beranda</Button></Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-7 md:px-6 md:py-10">
      <div className="mb-5 text-center">
        <p className="text-sm font-bold tracking-[0.25em] text-blue-300">BIOSKOIN</p>
        <h1 className="mt-2 text-2xl font-bold md:text-3xl">E-Ticket Anda</h1>
      </div>
      <Card className="overflow-hidden p-0">
        <div className="border-b border-dashed border-cinema-700 bg-cinema-800/60 p-5 text-center">
          {(() => {
            const ticketStatusMap = {
              dibayar: { label: 'Dibayar · Simulasi', style: 'bg-green-500/10 text-green-300' },
              selesai: { label: 'Selesai', style: 'bg-slate-500/20 text-slate-300' },
              menunggu_pembayaran: { label: 'Menunggu Pembayaran', style: 'bg-amber-500/15 text-amber-300' },
              dibatalkan: { label: 'Dibatalkan', style: 'bg-red-500/10 text-red-300' },
              kedaluwarsa: { label: 'Kedaluwarsa', style: 'bg-red-500/10 text-red-300' },
            }
            const statusView = ticketStatusMap[booking.status] || ticketStatusMap.dibayar
            return (
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase ${statusView.style}`}>
                {statusView.label}
              </span>
            )
          })()}
          <h2 className="mt-3 text-xl font-bold">{booking.movie.title}</h2>
          <p className="mt-1 text-sm text-slate-400">{booking.movie.genre?.length ? booking.movie.genre.join(' · ') : 'Tiket BIOSKOIN'}</p>
        </div>

        <div className="grid gap-6 p-5 sm:grid-cols-[1fr_auto] sm:p-7">
          <div className="space-y-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Bioskop</p>
              <p className="mt-1 font-semibold">{booking.cinema.name}</p>
              <p className="text-sm text-slate-400">{booking.cinema.city}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs uppercase tracking-wider text-slate-500">Studio</p><p className="mt-1 font-semibold">{booking.studio.name}</p></div>
              <div><p className="text-xs uppercase tracking-wider text-slate-500">Waktu</p><p className="mt-1 font-semibold">{booking.schedule.date}<br />{booking.schedule.time}</p></div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">Kursi</p>
              <p className="mt-1 font-semibold">{booking.seats.join(', ')}</p>
            </div>
            <div className="border-t border-cinema-700 pt-4">
              <p className="text-xs uppercase tracking-wider text-slate-500">Kode tiket</p>
              <p className="mt-1 break-all font-mono text-lg font-bold tracking-wider text-blue-300">{booking.code}</p>
            </div>
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-slate-400">Total dibayar</span>
              <span className="font-semibold">{formatPrice(booking.total)}</span>
            </div>
          </div>

          <div className="mx-auto flex w-fit flex-col items-center justify-center rounded-xl bg-white p-3 text-slate-900">
            <div className="grid grid-cols-11 gap-[2px]" aria-label="QR placeholder tiket">
              {qrPattern.join('').split('').map((pixel, index) => (
                <span key={index} className={`h-3 w-3 ${pixel === '1' ? 'bg-black' : 'bg-white'}`} />
              ))}
            </div>
            <p className="mt-2 text-[10px] font-bold tracking-wider">QR SIMULASI</p>
          </div>
        </div>
      </Card>

      <div className="no-print mt-5 flex flex-col gap-3 sm:flex-row">
        <Button className="flex-1" onClick={() => window.print()}>Cetak tiket</Button>
        <Button variant="secondary" className="flex-1" onClick={downloadTicket}>Unduh e-ticket</Button>
        <Link to="/pesanan" className="flex-1"><Button variant="ghost" className="w-full">Pesanan saya</Button></Link>
      </div>
      <p className="mt-4 text-center text-xs text-slate-500">E-ticket ini dibuat untuk simulasi proyek BIOSKOIN.</p>
      {location.state?.warning && (
        <p role="alert" className="mt-3 text-center text-sm text-amber-300">{location.state.warning}</p>
      )}
    </div>
  )
}
