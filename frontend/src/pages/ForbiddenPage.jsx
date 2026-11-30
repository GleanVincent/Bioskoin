import { Link } from 'react-router-dom'
import { Button, Card } from '../components'
import { useAuth } from '../context/useAuth'

export default function ForbiddenPage() {
  const { isAuthenticated, isAdmin } = useAuth()
  const homePath = isAdmin ? '/admin' : '/'

  return (
    <main className="grid min-h-screen place-items-center bg-cinema-950 px-4 py-10 text-slate-100">
      <Card className="w-full max-w-lg p-8 text-center">
        <p className="text-sm font-bold tracking-[0.3em] text-blue-300">BIOSKOIN</p>
        <p className="mt-6 text-6xl font-black text-blue-accent">403</p>
        <h1 className="mt-3 text-2xl font-bold">Akses ditolak</h1>
        <p className="mt-2 text-sm text-slate-400">Halaman ini hanya dapat diakses oleh admin.</p>
        <Link to={isAuthenticated ? homePath : '/login'}>
          <Button className="mt-6">{isAuthenticated ? 'Kembali' : 'Masuk'}</Button>
        </Link>
      </Card>
    </main>
  )
}
