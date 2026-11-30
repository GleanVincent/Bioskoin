import { getAdminBookings, getTransactions } from '../services/bookingService'
import { getUsers } from '../services/userService'

const formatPrice = (price) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(price || 0)

const statusLabels = [
  { value: 'dibayar', label: 'Dibayar' },
  { value: 'dibatalkan', label: 'Dibatalkan' },
  { value: 'selesai', label: 'Selesai' },
]

const getUserName = (users, id) => users.find((user) => user.id === id)?.name || id || '—'
const getUserEmail = (users, id) => users.find((user) => user.id === id)?.email || '—'

export const readOnlyAdminConfigs = {
  pemesanan: {
    title: 'Pemesanan',
    description: 'Daftar pesanan pelanggan. Halaman ini hanya-baca.',
    load: async () => {
      const [rows, users] = await Promise.all([getAdminBookings(), getUsers()])
      return { rows, context: { users } }
    },
    searchFields: ['code', 'status', (booking) => booking.movie.title, (booking, context) => getUserName(context.users, booking.userId)],
    filterKey: 'status',
    filterLabel: 'Status',
    filterOptions: statusLabels,
    columns: [
      { key: 'code', label: 'Kode', render: (booking) => <span className="font-mono">{booking.code}</span> },
      { key: 'userId', label: 'Pelanggan', render: (booking, context) => getUserName(context.users, booking.userId) },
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
    searchFields: ['bookingCode', 'paymentMethod', 'status', 'movieTitle', (transaction, context) => getUserEmail(context.users, transaction.userId)],
    filterKey: 'status',
    filterLabel: 'Status',
    filterOptions: statusLabels,
    columns: [
      { key: 'bookingCode', label: 'Kode Pesanan' },
      { key: 'userId', label: 'Email Pelanggan', render: (transaction, context) => getUserEmail(context.users, transaction.userId) },
      { key: 'movieTitle', label: 'Film' },
      { key: 'paymentMethod', label: 'Metode', render: (transaction) => transaction.paymentMethod?.replace('_SIMULASI', '') || '—' },
      { key: 'amount', label: 'Nominal', render: (transaction) => formatPrice(transaction.amount) },
      { key: 'status', label: 'Status', render: (transaction) => statusLabels.find((status) => status.value === transaction.status)?.label || transaction.status },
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
      { key: 'role', label: 'Peran', render: (user) => user.role === 'admin' ? 'Admin' : 'Pelanggan' },
      { key: 'points', label: 'Poin', render: (user) => Number(user.points || 0).toLocaleString('id-ID') },
    ],
  },
}
