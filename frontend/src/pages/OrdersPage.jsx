import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Card, Modal, Spinner } from '../components/UI'
import { useAuth, useBooking, useToast } from '../context/hooks'
import { USE_MOCK } from '../services/api'
import { cancelBooking, getBookingsByUser, recordPointTransaction } from '../services/bookingService'
import { getCancellationPoints, isBookingOpen, isScheduleInFuture } from '../utils/bookingRules'

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price || 0)

const statusPresentation = {
  menunggu_pembayaran: { label: 'Menunggu Pembayaran', tone: 'gold' },
  dibayar: { label: 'Dibayar', tone: 'success' },
  dibatalkan: { label: 'Dibatalkan', tone: 'danger' },
  kedaluwarsa: { label: 'Kedaluwarsa', tone: 'danger' },
  selesai: { label: 'Selesai', tone: 'neutral' },
}

export default function OrdersPage() {
  const navigate = useNavigate()
  const { user, updatePoints, refreshUser } = useAuth()
  const { setCheckoutDraft } = useBooking()
  const { notify } = useToast()
  const [bookings, setBookings] = useState([])
  const [cancelTarget, setCancelTarget] = useState(null)
  const [loading, setLoading] = useState(true)
  const [cancelLoading, setCancelLoading] = useState(false)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let active = true
    getBookingsByUser(user.id)
      .then((data) => { if (active) setBookings(data) })
      .catch((loadError) => { if (active) setError(loadError.message || 'Riwayat pesanan gagal dimuat.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [user.id])

  const confirmCancellation = async () => {
    if (!cancelTarget || cancelLoading) return
    setCancelLoading(true)
    setActionError('')
    try {
      const result = await cancelBooking(cancelTarget)
      if (USE_MOCK) {
        updatePoints(result.refundedPoints)
        recordPointTransaction({
          userId: user.id,
          amount: result.refundedPoints,
          description: `Pengembalian 50% pembatalan tiket ${cancelTarget.code}`,
          bookingCode: cancelTarget.code,
        })
      } else {
        await refreshUser()
      }
      setBookings((current) => current.map((booking) =>
        (booking.id === cancelTarget.id || booking.code === cancelTarget.code) ? result.booking : booking,
      ))
      setCancelTarget(null)
      notify(`${result.refundedPoints.toLocaleString('id-ID')} poin dikembalikan ke saldo Anda.`, 'success')
    } catch (cancelError) {
      setActionError(cancelError.message || 'Pembatalan gagal diproses.')
      notify(cancelError.message || 'Pembatalan gagal diproses.', 'error')
      try {
        setBookings(await getBookingsByUser(user.id))
      } catch (loadError) {
        setError(loadError.message || 'Riwayat pesanan gagal dimuat.')
      }
    } finally {
      setCancelLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 md:px-6 md:py-10">
      <p className="text-sm text-blue-300">Akun Anda</p>
      <h1 className="mt-1 text-2xl font-bold md:text-3xl">Pesanan Saya</h1>

      {loading ? (
        <div className="grid min-h-64 place-items-center"><Spinner label="Memuat riwayat pesanan..." /></div>
      ) : error ? (
        <p role="alert" className="mt-6 rounded-lg bg-red-500/10 p-4 text-red-300">{error}</p>
      ) : bookings.length === 0 ? (
        <Card className="mt-6 py-12 text-center">
          <h2 className="text-lg font-semibold">Belum ada pesanan</h2>
          <p className="mt-2 text-sm text-slate-400">Pesanan tiket Anda akan tampil di sini.</p>
          <Link to="/film"><Button className="mt-5">Cari film</Button></Link>
        </Card>
      ) : (
        <div className="mt-6 space-y-4">
          {bookings.map((booking) => {
            const status = statusPresentation[booking.status] || statusPresentation.dibayar
            const canCancel = booking.status === 'dibayar' && isScheduleInFuture(booking.schedule)
            const canViewTicket = booking.status === 'dibayar' || booking.status === 'selesai'
            return (
              <Card key={booking.code} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold">{booking.movie.title}</h2>
                    <p className="mt-1 text-sm text-slate-400">{booking.cinema.name} · {booking.studio.name}</p>
                    <p className="mt-1 text-sm text-slate-400">{booking.schedule.date} · {booking.schedule.time}</p>
                  </div>
                  <Badge tone={status.tone}>{status.label}</Badge>
                </div>

                <div className="mt-4 grid gap-3 border-t border-cinema-700 pt-4 text-sm sm:grid-cols-3">
                  <div><p className="text-slate-500">Kursi</p><p className="mt-1">{booking.seats.join(', ')}</p></div>
                  <div><p className="text-slate-500">Kode tiket</p><p className="mt-1 break-all font-mono">{booking.code}</p></div>
                  <div><p className="text-slate-500">Total</p><p className="mt-1 font-semibold">{formatPrice(booking.total)}</p></div>
                </div>

                {booking.status === 'dibatalkan' && (
                  <p className="mt-3 text-sm text-blue-300">Poin dikembalikan: {Number(booking.refundedPoints || 0).toLocaleString('id-ID')} poin</p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {booking.status === 'menunggu_pembayaran' && isBookingOpen(booking.schedule) && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setCheckoutDraft({
                          existingOrderId: booking.id,
                          userId: user.id,
                          movie: booking.movie,
                          cinema: booking.cinema,
                          studio: booking.studio,
                          schedule: booking.schedule,
                          seats: booking.seats,
                          subtotal: booking.subtotal,
                          promoDiscount: booking.promoDiscount,
                          pointsUsed: booking.pointsUsed,
                          total: booking.total,
                        })
                        navigate('/pembayaran')
                      }}
                    >
                      Bayar Sekarang
                    </Button>
                  )}
                  {canViewTicket && <Link to={`/tiket/${booking.code}`}><Button variant="secondary" size="sm">Lihat E-Ticket</Button></Link>}
                  {canCancel && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => { setActionError(''); setCancelTarget(booking) }}
                    >
                      Batalkan
                    </Button>
                  )}
                  {booking.status === 'dibayar' && !canCancel && <span className="self-center text-xs text-slate-500">Pembatalan tidak tersedia karena jadwal telah dimulai.</span>}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => { if (!cancelLoading) setCancelTarget(null) }}
        title="Konfirmasi pembatalan"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" disabled={cancelLoading} onClick={() => setCancelTarget(null)}>Kembali</Button>
            <Button variant="danger" disabled={cancelLoading} onClick={confirmCancellation}>
              {cancelLoading ? <Spinner label="Memproses..." size="sm" /> : 'Ya, batalkan tiket'}
            </Button>
          </div>
        }
      >
        {cancelTarget && (
          <div>
            <p className="text-slate-300">Batalkan tiket <strong>{cancelTarget.movie.title}</strong> untuk kursi {cancelTarget.seats.join(', ')}?</p>
            <div className="mt-4 rounded-lg border border-blue-accent/30 bg-blue-accent/10 p-4">
              <p className="text-sm text-slate-300">Pengembalian 50% harga tiket</p>
              <p className="mt-1 text-2xl font-bold text-blue-300">
                {getCancellationPoints(USE_MOCK ? (cancelTarget.subtotal ?? cancelTarget.total) : cancelTarget.total).toLocaleString('id-ID')} poin BIOSKOIN
              </p>
              <p className="mt-2 text-xs text-slate-400">Poin tidak dapat ditukar menjadi uang.</p>
            </div>
            {actionError && <p role="alert" className="mt-3 text-sm text-red-300">{actionError}</p>}
          </div>
        )}
      </Modal>
    </div>
  )
}
