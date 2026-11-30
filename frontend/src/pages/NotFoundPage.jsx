import { Link } from 'react-router-dom'
import { Button, Card } from '../components'
import { useAuth } from '../context/useAuth'

export default function NotFoundPage() {
  const { isAuthenticated, isAdmin } = useAuth()
  const homePath = isAdmin ? '/admin' : isAuthenticated ? '/' : '/login'

  return (
    <main className="grid min-h-screen place-items-center bg-cinema-950 px-4 py-10 text-slate-100">
      <Card className="w-full max-w-lg p-8 text-center">
        <p className="text-sm font-bold tracking-[0.3em] text-blue-300">BIOSKOIN</p>
        <p className="mt-6 text-6xl font-black text-blue-accent">404</p>
        <h1 className="mt-3 text-2xl font-bold">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm text-slate-400">Alamat yang Anda buka tidak tersedia atau sudah berubah.</p>
        <Link to={homePath}>
          <Button className="mt-6">Kembali ke halaman utama</Button>
        </Link>
      </Card>
    </main>
  )
}
