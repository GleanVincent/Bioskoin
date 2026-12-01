import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '../components/UI'
import { USE_MOCK } from '../services/api'
import { getUsers } from '../services/authService'
import { getAdminBookings, getAdminStats } from '../services/bookingService'
import { getMovies } from '../services/catalogService'

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price)

const localDateKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const metricsConfig = [
  { key: 'movies', label: 'Total Film', format: (value) => value.toLocaleString('id-ID'), icon: '▣' },
  { key: 'todayOrders', label: 'Pemesanan Hari Ini', format: (value) => value.toLocaleString('id-ID'), icon: '▧' },
  { key: 'revenue', label: 'Pendapatan Simulasi', format: formatPrice, icon: '↗' },
  { key: 'users', label: 'Pengguna', format: (value) => value.toLocaleString('id-ID'), icon: '♙' },
]

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState({ movies: 0, todayOrders: 0, revenue: 0, users: 0 })
  const [bestSeller, setBestSeller] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const loadDashboard = USE_MOCK
      ? Promise.all([getMovies(), getAdminBookings(), getUsers()]).then(([movies, bookings, users]) => {
          const today = localDateKey(new Date())
          return {
            metrics: {
              movies: movies.length,
              todayOrders: bookings.filter((booking) => localDateKey(new Date(booking.createdAt)) === today).length,
              revenue: bookings
                .filter((booking) => booking.status !== 'dibatalkan')
                .reduce((total, booking) => total + Number(booking.total || 0), 0),
              users: users.length,
            },
            bestSeller: null,
          }
        })
      : getAdminStats().then((stats) => ({
          metrics: {
            movies: stats.totalFilm || 0,
            todayOrders: stats.pemesananHariIni || 0,
            revenue: stats.totalPendapatan || 0,
            users: stats.totalPengguna || 0,
          },
          bestSeller: stats.filmTerlaris || null,
        }))

    loadDashboard
      .then((result) => {
        if (!active) return
        setMetrics(result.metrics)
        setBestSeller(result.bestSeller)
      })
      .catch((loadError) => { if (active) setError(loadError.message || 'Ringkasan dashboard gagal dimuat.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const hasDashboardData = Object.values(metrics).some((value) => value > 0)

  return (
    <div>
      <p className="text-sm text-blue-300">Ringkasan BIOSKOIN</p>
      <h1 className="mt-1 text-2xl font-bold md:text-3xl">Dashboard Admin</h1>
      <p className="mt-2 text-sm text-slate-400">Pantau katalog, pemesanan, pendapatan simulasi, dan pengguna.</p>

      {error && <p role="alert" className="mt-5 rounded-lg bg-red-500/10 p-4 text-red-300">{error}</p>}
      {!loading && !error && !hasDashboardData && (
        <Card className="mt-5 text-sm text-slate-300" role="status">
          Belum ada data untuk ditampilkan. Mulai dengan menambahkan film dan jadwal.
        </Card>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricsConfig.map((metric) => (
          <Card key={metric.key}>
            <div className="flex items-start justify-between">
              <p className="text-sm text-slate-400">{metric.label}</p>
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-accent/10 text-blue-300">{metric.icon}</span>
            </div>
            <p className="mt-5 text-2xl font-bold">{loading ? '—' : metric.format(metrics[metric.key])}</p>
          </Card>
        ))}
      </div>

      {bestSeller && (
        <Card className="mt-6 flex flex-wrap items-center justify-between gap-4 border-blue-accent/30 bg-blue-accent/5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-300">Film Terlaris</p>
            <p className="mt-1 text-lg font-bold text-white">{bestSeller.judul}</p>
          </div>
          <p className="text-sm text-slate-300">
            <strong className="text-blue-300">{bestSeller.jumlahTiket}</strong> tiket · {bestSeller.jumlahPemesanan} pesanan dibayar
          </p>
        </Card>
      )}

      <Card className="mt-6">
        <h2 className="text-lg font-bold">Akses Cepat</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Film', '/admin/film'],
            ['Jadwal', '/admin/jadwal'],
            ['Promo', '/admin/promo'],
            ['Pemesanan', '/admin/pemesanan'],
            ['Transaksi', '/admin/transaksi'],
            ['Pengguna', '/admin/pengguna'],
          ].map(([label, path]) => (
            <Link key={path} to={path} className="rounded-lg border border-cinema-700 bg-cinema-950/60 p-4 text-sm font-medium hover:border-blue-accent/70 hover:text-blue-300">
              Kelola {label} <span className="float-right">→</span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  )
}
