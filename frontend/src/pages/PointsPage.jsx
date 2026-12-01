import { useEffect, useState } from 'react'
import { Badge, Card, Spinner } from '../components/UI'
import { useAuth } from '../context/hooks'
import { USE_MOCK } from '../services/api'
import { getPointHistory } from '../services/bookingService'

const formatDate = (date) => new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
}).format(new Date(date))

export default function PointsPage() {
  const { user, refreshUser } = useAuth()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      getPointHistory(user.id),
      !USE_MOCK ? refreshUser() : Promise.resolve(null),
    ])
      .then(([data]) => { if (active) setHistory(data) })
      .catch((loadError) => { if (active) setError(loadError.message || 'Riwayat poin gagal dimuat.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [refreshUser, user.id])

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 md:px-6 md:py-10">
      <p className="text-sm text-blue-300">BIOSKOIN Rewards</p>
      <h1 className="mt-1 text-2xl font-bold md:text-3xl">Poin Saya</h1>

      <Card className="mt-6 border-blue-accent/40 bg-gradient-to-br from-blue-950 to-cinema-900">
        <p className="text-sm text-slate-300">Saldo poin tersedia</p>
        <p className="mt-2 text-4xl font-black text-blue-300">{Number(user.points || 0).toLocaleString('id-ID')}</p>
        <p className="mt-1 text-sm text-slate-400">poin BIOSKOIN</p>
      </Card>

      <div className="mt-6 rounded-lg border border-amber-400/20 bg-amber-500/5 p-4 text-sm text-amber-100">
        Poin BIOSKOIN hanya dapat digunakan untuk mengurangi pembayaran tiket dan tidak bisa ditukar menjadi uang.
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-bold">Riwayat Poin</h2>
        {loading ? (
          <div className="grid min-h-40 place-items-center"><Spinner label="Memuat riwayat..." /></div>
        ) : error ? (
          <p role="alert" className="mt-4 rounded-lg bg-red-500/10 p-4 text-red-300">{error}</p>
        ) : history.length === 0 ? (
          <Card className="mt-4 text-center text-sm text-slate-400">Belum ada transaksi poin.</Card>
        ) : (
          <div className="mt-4 space-y-3">
            {history.map((transaction) => (
              <Card key={transaction.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium">{transaction.description}</p>
                  <p className="mt-1 text-xs text-slate-500">{formatDate(transaction.createdAt)}</p>
                  {transaction.bookingCode && <p className="mt-1 text-xs text-slate-500">Kode tiket: {transaction.bookingCode}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={transaction.amount > 0 ? 'success' : 'danger'}>{transaction.direction}</Badge>
                  <span className={`font-bold ${transaction.amount > 0 ? 'text-green-300' : 'text-red-300'}`}>
                    {transaction.amount > 0 ? '+' : ''}{transaction.amount.toLocaleString('id-ID')}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
