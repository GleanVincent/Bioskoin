import { Link } from 'react-router-dom'
import { Button, Card } from '../components/UI'
import { useAuth } from '../context/hooks'

const presets = {
  403: {
    title: 'Akses ditolak',
    message: 'Halaman ini hanya dapat diakses oleh admin.',
    buttonLabel: (isAuthenticated) => (isAuthenticated ? 'Kembali' : 'Masuk'),
    targetPath: ({ isAuthenticated, isAdmin }) => (!isAuthenticated ? '/login' : isAdmin ? '/admin' : '/'),
  },
  404: {
    title: 'Halaman tidak ditemukan',
    message: 'Alamat yang Anda buka tidak tersedia atau sudah berubah.',
    buttonLabel: () => 'Kembali ke halaman utama',
    targetPath: ({ isAuthenticated, isAdmin }) => (isAdmin ? '/admin' : isAuthenticated ? '/' : '/login'),
  },
}

export default function StatusPage({ code = 404 }) {
  const { isAuthenticated, isAdmin } = useAuth()
  const preset = presets[code] || presets[404]

  return (
    <main className="grid min-h-screen place-items-center bg-cinema-950 px-4 py-10 text-slate-100">
      <Card className="w-full max-w-lg p-8 text-center">
        <p className="text-sm font-bold tracking-[0.3em] text-blue-300">BIOSKOIN</p>
        <p className="mt-6 text-6xl font-black text-blue-accent">{code}</p>
        <h1 className="mt-3 text-2xl font-bold">{preset.title}</h1>
        <p className="mt-2 text-sm text-slate-400">{preset.message}</p>
        <Link to={preset.targetPath({ isAuthenticated, isAdmin })}>
          <Button shape="pill" className="mt-6">{preset.buttonLabel(isAuthenticated)}</Button>
        </Link>
      </Card>
    </main>
  )
}
