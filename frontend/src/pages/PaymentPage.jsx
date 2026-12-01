import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Spinner } from '../components/UI'
import { useAuth, useBooking, useToast } from '../context/hooks'
import { USE_MOCK } from '../services/api'
import { createBooking, recordPointTransaction } from '../services/bookingService'

const paymentMethods = [
  { id: 'QRIS_SIMULASI', title: 'QRIS', description: 'Pembayaran QRIS simulasi' },
  { id: 'TRANSFER_SIMULASI', title: 'Transfer Bank', description: 'Transfer bank simulasi' },
  { id: 'EWALLET_SIMULASI', title: 'E-wallet', description: 'Dompet digital simulasi' },
]

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price)

export default function PaymentPage() {
  const navigate = useNavigate()
  const { user, updatePoints, refreshUser } = useAuth()
  const { notify } = useToast()
  const { checkoutDraft, setCheckoutDraft } = useBooking()
  const [method, setMethod] = useState(paymentMethods[0].id)
  const [scenario, setScenario] = useState('berhasil')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const handlePay = async () => {
    if (!checkoutDraft || loading) return
    setLoading(true)
    setResult(null)
    await new Promise((resolve) => setTimeout(resolve, USE_MOCK ? 2000 : 400))

    if (scenario === 'gagal') {
      const message = 'Pembayaran simulasi gagal. Tidak ada pesanan atau potongan poin yang disimpan.'
      setResult({ status: 'gagal', message })
      notify(message, 'error')
      setLoading(false)
      return
    }

    let deductedPoints = false
    try {
      if (checkoutDraft.pointsUsed > (user?.points || 0)) {
        throw new Error('Saldo poin tidak mencukupi. Kembali ke checkout dan perbarui penggunaan poin.')
      }

      if (USE_MOCK && checkoutDraft.pointsUsed > 0) {
        updatePoints(-checkoutDraft.pointsUsed)
        deductedPoints = true
      }

      const booking = await createBooking({
        ...checkoutDraft,
        paymentMethod: method,
      })
      if (USE_MOCK && checkoutDraft.pointsUsed > 0) {
        try {
          recordPointTransaction({
            userId: user.id,
            amount: -checkoutDraft.pointsUsed,
            description: `Poin digunakan untuk pembayaran tiket ${booking.code}`,
            bookingCode: booking.code,
          })
        } catch {
          setResult({
            status: 'berhasil',
            booking,
            warning: 'Pesanan tersimpan, tetapi riwayat penggunaan poin gagal diperbarui.',
          })
          navigate(`/tiket/${booking.code}`, {
            replace: true,
            state: { warning: 'Riwayat penggunaan poin gagal diperbarui.' },
          })
          return
        }
      }
      if (!USE_MOCK) {
        await refreshUser()
      }
      setResult({ status: 'berhasil', booking })
      notify('Pembayaran berhasil. E-ticket siap digunakan.', 'success')
      navigate(`/tiket/${booking.code}`, { replace: true })
    } catch (error) {
      if (error.orderId && !checkoutDraft.existingOrderId) {
        setCheckoutDraft({ ...checkoutDraft, existingOrderId: error.orderId })
      }
      if (deductedPoints) {
        try {
          updatePoints(checkoutDraft.pointsUsed)
        } catch {
          setResult({
            status: 'gagal',
            message: `${error.message}. Pengembalian poin otomatis gagal; saldo perlu diperiksa.`,
          })
          setLoading(false)
          return
        }
      }
      setResult({ status: 'gagal', message: error.message || 'Pembayaran simulasi gagal.' })
      notify(error.message || 'Pembayaran simulasi gagal.', 'error')
    } finally {
      setLoading(false)
    }
  }

  if (!checkoutDraft) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Data checkout tidak ditemukan</h1>
        <p className="mt-2 text-slate-400">Silakan pilih film, jadwal, dan kursi terlebih dahulu.</p>
        <Button className="mt-5" onClick={() => navigate('/film')}>Cari film</Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-7 md:px-6 md:py-10">
      <p className="text-sm font-bold tracking-widest text-blue-300">SIMULASI — TANPA TRANSAKSI NYATA</p>
      <h1 className="mt-2 text-2xl font-bold md:text-3xl">Pembayaran</h1>

      <Card className="mt-6 border-amber-400/30 bg-amber-500/5">
        <p className="font-semibold text-amber-200">Mode simulasi</p>
        <p className="mt-1 text-sm text-slate-400">Tidak ada uang yang ditarik. Pilih hasil simulasi untuk mencoba alur berhasil atau gagal.</p>
      </Card>

      <Card className="mt-5">
        <h2 className="font-bold">Rincian pesanan</h2>
        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex justify-between gap-3"><span>{checkoutDraft.movie.title}</span><span>{checkoutDraft.schedule.time}</span></div>
          <p className="text-slate-400">{checkoutDraft.cinema.name} · {checkoutDraft.studio.name}</p>
          <p className="text-slate-400">Kursi: {checkoutDraft.seats.join(', ')}</p>
          <div className="flex justify-between border-t border-cinema-700 pt-3 font-semibold"><span>Total simulasi</span><span className="text-blue-300">{formatPrice(checkoutDraft.total)}</span></div>
        </div>
      </Card>

      <fieldset className="mt-6">
        <legend className="mb-3 text-lg font-bold">Pilih metode pembayaran</legend>
        <div className="space-y-3">
          {paymentMethods.map((payment) => (
            <label key={payment.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${method === payment.id ? 'cinema-active-pill' : 'border-cinema-700 bg-cinema-900 hover:border-blue-accent/50'}`}>
              <input type="radio" name="payment-method" value={payment.id} checked={method === payment.id} onChange={() => setMethod(payment.id)} className="accent-blue-400" />
              <span>
                <span className="block font-semibold">{payment.title}</span>
                <span className="mt-1 block text-sm text-slate-400">{payment.description}</span>
              </span>
              <span className="ml-auto text-xs font-bold tracking-wider text-amber-300">SIMULASI</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-5 block text-sm text-slate-300">
        Hasil simulasi
        <select value={scenario} onChange={(event) => setScenario(event.target.value)} disabled={loading} className="mt-2 h-11 w-full rounded-xl border border-cinema-700 bg-cinema-950/75 px-3 text-slate-100 focus:border-blue-accent focus:outline-none">
          <option value="berhasil">Berhasil</option>
          <option value="gagal">Gagal</option>
        </select>
      </label>

      <Button shape="pill" className="mt-6 w-full" size="lg" disabled={loading} onClick={handlePay}>
        {loading ? <Spinner label="Memproses simulasi..." size="sm" /> : `Bayar ${formatPrice(checkoutDraft.total)}`}
      </Button>

      {result?.status === 'gagal' && (
        <p role="alert" className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">{result.message}</p>
      )}
      {result?.status === 'berhasil' && (
        <p role="status" className="mt-4 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-300">Pembayaran simulasi berhasil. E-ticket sedang dibuka.</p>
      )}
      <button type="button" disabled={loading} onClick={() => navigate('/checkout')} className="mt-4 w-full text-center text-sm text-slate-400 hover:text-white">Kembali ke checkout</button>
    </div>
  )
}
