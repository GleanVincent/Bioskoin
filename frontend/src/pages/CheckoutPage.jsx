import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, Input, Spinner } from '../components/UI'
import { useAuth, useBooking, useToast } from '../context/hooks'
import { createMoviePosterPlaceholder } from '../utils/posterPlaceholder'
import { USE_MOCK } from '../services/api'
import { getCinemaById, getMovieById, getPromos, getStudioById, validateCheckoutPromo } from '../services/catalogService'
import { applyPromoCode, calculatePromoDiscount, validatePromo } from '../utils/promo'

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price)

export default function CheckoutPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { notify } = useToast()
  const {
    schedule,
    seats,
    appliedPromo,
    pointsToUse,
    subtotal,
    setAppliedPromo,
    setPointsToUse,
    setCheckoutDraft,
  } = useBooking()
  const [details, setDetails] = useState(null)
  const [promos, setPromos] = useState([])
  const [promoCode, setPromoCode] = useState('')
  const [promoMessage, setPromoMessage] = useState('')
  const [promoError, setPromoError] = useState(false)
  const [loading, setLoading] = useState(Boolean(schedule))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!schedule) return undefined

    let active = true
    Promise.all([
      getMovieById(schedule.movieId),
      getCinemaById(schedule.cinemaId),
      getStudioById(schedule.studioId),
      getPromos(),
    ])
      .then(([movie, cinema, studio, promoList]) => {
        if (!active) return
        setDetails({ movie, cinema, studio })
        setPromos(promoList)
      })
      .catch(() => { if (active) setError('Ringkasan checkout gagal dimuat.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [schedule])

  const activePromoValidation = appliedPromo
    ? validatePromo(appliedPromo, { seatCount: seats.length })
    : null
  const promoDiscount = !USE_MOCK && appliedPromo?.serverDiscount !== undefined
    ? appliedPromo.serverDiscount
    : activePromoValidation?.valid
      ? calculatePromoDiscount(appliedPromo, subtotal, seats.length)
      : 0
  const remainingAfterPromo = Math.max(0, subtotal - promoDiscount)
  const pointsAvailable = Math.min(user?.points || 0, remainingAfterPromo)
  const effectivePointsUsed = Math.min(pointsToUse, pointsAvailable)
  const total = Math.max(0, remainingAfterPromo - effectivePointsUsed)

  const handleApplyPromo = async (code) => {
    const normalized = String(code || '').trim().toUpperCase()
    if (!normalized) {
      setPromoCode('')
      setPromoError(true)
      setPromoMessage('Masukkan kode promo terlebih dahulu.')
      setAppliedPromo(null)
      notify('Masukkan kode promo terlebih dahulu.', 'error')
      return
    }
    if (USE_MOCK) {
      const result = applyPromoCode(normalized, promos, { subtotal, seatCount: seats.length })
      setPromoCode(normalized)
      setPromoError(!result.valid)
      setPromoMessage(result.message)
      setAppliedPromo(result.valid ? result.promo : null)
      notify(result.message, result.valid ? 'success' : 'error')
      return
    }
    try {
      const quote = await validateCheckoutPromo({
        scheduleId: schedule.id,
        seats,
        promoCode: normalized,
        pointsToUse: 0,
      })
      const matched = promos.find((item) => item.code === quote.code) || {
        id: quote.code,
        code: quote.code,
        name: quote.name,
      }
      setPromoCode(quote.code)
      setPromoError(false)
      setPromoMessage('Promo berhasil digunakan.')
      setAppliedPromo({ ...matched, serverDiscount: quote.discount })
      notify('Promo berhasil digunakan.', 'success')
    } catch (promoApiError) {
      setPromoCode(normalized)
      setPromoError(true)
      setPromoMessage(promoApiError.message || 'Kode promo tidak valid.')
      setAppliedPromo(null)
      notify(promoApiError.message || 'Kode promo tidak valid.', 'error')
    }
  }

  const handleContinue = () => {
    if (!schedule || !seats.length || !details?.movie || !details.cinema || !details.studio) return
    setCheckoutDraft({
      userId: user.id,
      movie: details.movie,
      cinema: details.cinema,
      studio: details.studio,
      schedule,
      seats: [...seats],
      subtotal,
      promo: activePromoValidation?.valid
        ? { code: appliedPromo.code, name: appliedPromo.name, discount: promoDiscount }
        : null,
      promoDiscount,
      pointsUsed: effectivePointsUsed,
      total,
    })
    navigate('/pembayaran')
  }

  if (loading) {
    return <div className="grid min-h-80 place-items-center"><Spinner label="Memuat checkout..." /></div>
  }

  if (!schedule || !seats.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Pilih jadwal dan kursi terlebih dahulu</h1>
        <p className="mt-2 text-slate-400">Ringkasan checkout akan tersedia setelah kursi dipilih.</p>
        <Button className="mt-5" onClick={() => navigate('/film')}>Cari film</Button>
      </div>
    )
  }

  if (error) {
    return <p role="alert" className="mx-auto my-12 max-w-4xl rounded-lg bg-red-500/10 p-4 text-red-300">{error}</p>
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 md:px-6 md:py-10">
      <p className="text-sm text-blue-300">Satu langkah lagi</p>
      <h1 className="mt-1 text-2xl font-bold md:text-3xl">Checkout</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_21rem]">
        <div className="space-y-5">
          <Card>
            <h2 className="text-lg font-bold">Ringkasan Film</h2>
            <div className="mt-4 flex gap-4">
              <img src={details?.movie?.posterUrl || createMoviePosterPlaceholder(details?.movie?.title || 'BIOSKOIN')} alt={`Poster ${details?.movie?.title || ''}`} className="h-32 w-22 rounded-lg object-cover" />
              <div className="min-w-0">
                <h3 className="font-semibold">{details?.movie?.title}</h3>
                <p className="mt-1 text-sm text-slate-400">{details?.cinema?.name}</p>
                <p className="mt-1 text-sm text-slate-400">{details?.studio?.name} · {schedule.date} · {schedule.time}</p>
                <p className="mt-3 text-sm text-slate-300">Kursi: {seats.join(', ')}</p>
              </div>
            </div>
            <div className="mt-5 flex justify-between border-t border-cinema-700 pt-4 text-sm">
              <span className="text-slate-400">{seats.length} tiket × {formatPrice(schedule.price)}</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-bold">Kode Promo</h2>
            <form
              className="mt-4 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                handleApplyPromo(promoCode)
              }}
            >
              <Input
                name="promo"
                aria-label="Kode promo"
                placeholder="Masukkan kode promo"
                value={promoCode}
                onChange={(event) => setPromoCode(event.target.value.toUpperCase())}
              />
              <Button type="submit" variant="secondary" className="shrink-0">Pakai</Button>
            </form>
            {promoMessage && (
              <p role={promoError ? 'alert' : 'status'} className={`mt-2 text-sm ${promoError ? 'text-red-300' : 'text-green-300'}`}>
                {promoMessage}
              </p>
            )}
            {activePromoValidation && !activePromoValidation.valid && (
              <p className="mt-2 text-sm text-amber-300">{activePromoValidation.message}</p>
            )}

            <div className="mt-5 space-y-2">
              <p className="text-sm font-medium text-slate-300">Promo tersedia</p>
              {promos.map((promo) => (
                <button
                  type="button"
                  key={promo.id}
                  onClick={() => handleApplyPromo(promo.code)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${appliedPromo?.id === promo.id ? 'cinema-active-pill' : 'border-cinema-700 bg-cinema-950/60 hover:border-blue-accent/60'}`}
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">{promo.name}</span>
                    <span className="mt-1 block text-xs text-slate-400">{promo.description}</span>
                    <span className="mt-1 block text-xs text-slate-500">Min. {promo.minSeats} kursi · sampai {String(promo.validUntil || '').slice(0, 10)}</span>
                  </span>
                  <Badge tone={appliedPromo?.id === promo.id ? 'success' : 'blue'}>{promo.code}</Badge>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-bold">Poin BIOSKOIN</h2>
            <label className="mt-4 flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className="mt-1 accent-blue-400"
                checked={effectivePointsUsed > 0}
                disabled={pointsAvailable === 0}
                onChange={(event) => setPointsToUse(event.target.checked ? pointsAvailable : 0)}
              />
              <span>
                <span className="block text-sm font-medium">Gunakan poin untuk mengurangi pembayaran</span>
                <span className="mt-1 block text-xs text-slate-400">
                  Saldo {Number(user?.points || 0).toLocaleString('id-ID')} poin · 1 poin = Rp1
                </span>
              </span>
            </label>
            {effectivePointsUsed > 0 && (
              <p className="mt-3 text-sm text-blue-300">Digunakan: {effectivePointsUsed.toLocaleString('id-ID')} poin ({formatPrice(effectivePointsUsed)})</p>
            )}
          </Card>
        </div>

        <Card className="h-fit lg:sticky lg:top-24">
          <h2 className="text-lg font-bold">Rincian Pembayaran</h2>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3"><span className="text-slate-400">Subtotal tiket</span><span>{formatPrice(subtotal)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Diskon promo</span><span className="text-green-300">− {formatPrice(promoDiscount)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-400">Poin digunakan</span><span className="text-blue-300">− {formatPrice(effectivePointsUsed)}</span></div>
            <div className="flex justify-between gap-3 border-t border-cinema-700 pt-4 text-base font-bold"><span>Total bayar</span><span>{formatPrice(total)}</span></div>
          </div>
          <Button shape="pill" className="mt-6 w-full" onClick={handleContinue}>Lanjut ke Pembayaran</Button>
          <button type="button" onClick={() => navigate(-1)} className="mt-3 w-full text-center text-sm text-slate-400 hover:text-white">Kembali pilih kursi</button>
        </Card>
      </div>
    </div>
  )
}
