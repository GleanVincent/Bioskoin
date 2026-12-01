import { useEffect, useState } from 'react'
import DataTable from '../components/DataTable'
import { Card } from '../components/UI'
import { USE_MOCK } from '../services/api'
import { getUsers } from '../services/authService'
import { getAdminBookings, getTransactions } from '../services/bookingService'

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price || 0)

const statusLabels = [
  { value: 'menunggu_pembayaran', label: 'Menunggu Pembayaran' },
  { value: 'dibayar', label: 'Dibayar' },
  { value: 'dibatalkan', label: 'Dibatalkan' },
  { value: 'kedaluwarsa', label: 'Kedaluwarsa' },
  { value: 'selesai', label: 'Selesai' },
]

const transactionStatusLabels = USE_MOCK
  ? statusLabels
  : [
      { value: 'berhasil', label: 'Berhasil' },
      { value: 'gagal', label: 'Gagal' },
    ]

const getUserName = (users, id, row) => row?.userName || users.find((user) => user.id === id)?.name || id || '—'
const getUserEmail = (users, id, row) => row?.userEmail || users.find((user) => user.id === id)?.email || '—'

const configs = {
  pemesanan: {
    title: 'Pemesanan',
    description: 'Daftar pesanan pelanggan. Halaman ini hanya-baca.',
    load: async () => {
      const [rows, users] = await Promise.all([getAdminBookings(), getUsers()])
      return { rows, context: { users } }
    },
    searchFields: ['code', 'status', (booking) => booking.movie.title, (booking, context) => getUserName(context.users, booking.userId, booking)],
    filterKey: 'status',
    filterLabel: 'Status',
    filterOptions: statusLabels,
    columns: [
      { key: 'code', label: 'Kode', render: (booking) => <span className="font-mono">{booking.code}</span> },
      { key: 'userId', label: 'Pelanggan', render: (booking, context) => getUserName(context.users, booking.userId, booking) },
      { key: 'movie', label: 'Film', render: (booking) => booking.movie.title },
      { key: 'seats', label: 'Kursi', render: (booking) => booking.seats.join(', ') },
      { key: 'status', label: 'Status', render: (booking) => statusLabels.find((status) => status.value === booking.status)?.label || booking.status },
      { key: 'total', label: 'Total', render: (booking) => formatPrice(booking.total) },
    ],
  },
  transaksi: {
    title: 'Transaksi',
    description: 'Riwayat transaksi simulasi pembayaran. Halaman ini hanya-baca.',
    load: async () => {
      const [rows, users] = await Promise.all([getTransactions(), getUsers()])
      return { rows, context: { users } }
    },
    searchFields: ['bookingCode', 'paymentMethod', 'status', 'movieTitle', (transaction, context) => getUserEmail(context.users, transaction.userId, transaction)],
    filterKey: 'status',
    filterLabel: 'Status',
    filterOptions: transactionStatusLabels,
    columns: [
      { key: 'bookingCode', label: 'Kode Pesanan' },
      { key: 'userId', label: 'Email Pelanggan', render: (transaction, context) => getUserEmail(context.users, transaction.userId, transaction) },
      { key: 'movieTitle', label: 'Film' },
      { key: 'paymentMethod', label: 'Metode', render: (transaction) => transaction.paymentMethod?.replace('_SIMULASI', '') || '—' },
      { key: 'amount', label: 'Nominal', render: (transaction) => formatPrice(transaction.amount) },
      { key: 'status', label: 'Status', render: (transaction) => transactionStatusLabels.find((status) => status.value === transaction.status)?.label || transaction.status },
    ],
  },
  pengguna: {
    title: 'Pengguna',
    description: 'Daftar akun pelanggan dan admin. Data ditampilkan tanpa password.',
    load: async () => ({ rows: await getUsers() }),
    searchFields: ['name', 'email', 'role'],
    filterKey: 'role',
    filterLabel: 'Peran',
    filterOptions: [
      { value: 'pelanggan', label: 'Pelanggan' },
      { value: 'admin', label: 'Admin' },
    ],
    columns: [
      { key: 'name', label: 'Nama' },
      { key: 'email', label: 'Email' },
      { key: 'role', label: 'Peran', render: (user) => (user.role === 'admin' ? 'Admin' : 'Pelanggan') },
      { key: 'points', label: 'Poin', render: (user) => Number(user.points || 0).toLocaleString('id-ID') },
    ],
  },
}

export default function AdminReadOnlyPage({ resource }) {
  const config = configs[resource]
  const [rows, setRows] = useState([])
  const [context, setContext] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    config.load()
      .then(({ rows: data, context: refs = {} }) => {
        if (!active) return
        setRows(data)
        setContext(refs)
      })
      .catch((loadError) => { if (active) setError(loadError.message || `${config.title} gagal dimuat.`) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [config])

  return (
    <div>
      <p className="text-sm text-blue-300">Data operasional</p>
      <h1 className="mt-1 text-2xl font-bold md:text-3xl">{config.title}</h1>
      <p className="mt-2 text-sm text-slate-400">{config.description}</p>
      <Card className="mt-6 p-4 sm:p-5">
        {loading ? (
          <p className="py-12 text-center text-sm text-slate-400">Memuat data...</p>
        ) : error ? (
          <p role="alert" className="rounded-lg bg-red-500/10 p-4 text-sm text-red-300">{error}</p>
        ) : (
          <DataTable
            rows={rows}
            columns={config.columns}
            searchFields={config.searchFields}
            searchPlaceholder={`Cari ${config.title.toLowerCase()}...`}
            filterKey={config.filterKey}
            filterLabel={config.filterLabel}
            filterOptions={config.filterOptions}
            context={context}
            emptyMessage={`Belum ada data ${config.title.toLowerCase()}.`}
          />
        )}
      </Card>
    </div>
  )
}
