import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const adminLinks = [
  { label: 'Dashboard', path: '/admin', icon: '▦', end: true },
  { label: 'Film', path: '/admin/film', icon: '▣' },
  { label: 'Bioskop', path: '/admin/bioskop', icon: '⌂' },
  { label: 'Studio', path: '/admin/studio', icon: '▤' },
  { label: 'Jadwal', path: '/admin/jadwal', icon: '◷' },
  { label: 'Promo', path: '/admin/promo', icon: '％' },
  { label: 'Pemesanan', path: '/admin/pemesanan', icon: '▧' },
  { label: 'Transaksi', path: '/admin/transaksi', icon: '↔' },
  { label: 'Pengguna', path: '/admin/pengguna', icon: '♙' },
]

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const signOut = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-cinema-950 text-slate-100 md:flex">
      <header className="flex h-16 items-center justify-between border-b border-cinema-700 bg-cinema-900 px-4 md:hidden">
        <button type="button" onClick={() => setMenuOpen((open) => !open)} className="grid h-10 w-10 place-items-center rounded-lg border border-cinema-700" aria-label="Buka navigasi admin">
          {menuOpen ? '×' : '☰'}
        </button>
        <span className="font-bold tracking-widest text-blue-400">BIOSKOIN ADMIN</span>
        <span className="w-10" />
      </header>

      <aside className={`${menuOpen ? 'block' : 'hidden'} absolute inset-x-0 top-16 z-40 border-b border-cinema-700 bg-cinema-900 p-4 md:relative md:inset-auto md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:overflow-hidden md:border-b-0 md:border-r md:p-5`}>
        <div className="mb-7 hidden px-3 pt-2 md:block">
          <p className="font-black tracking-[0.18em] text-blue-400">BIOSKOIN</p>
          <p className="mt-1 text-xs uppercase tracking-widest text-slate-500">Panel Admin</p>
        </div>
        <nav className="space-y-1 md:min-h-0 md:flex-1 md:overflow-y-auto">
          {adminLinks.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${isActive ? 'cinema-active-pill font-semibold text-blue-100' : 'border-transparent text-slate-300 hover:bg-cinema-800 hover:text-white'}`}
            >
              <span className="w-5 text-center" aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-7 border-t border-cinema-700 pt-4 md:mt-auto md:shrink-0">
          <p className="truncate px-3 text-sm font-medium">{user?.name}</p>
          <p className="mt-1 px-3 text-xs text-slate-500">Administrator</p>
          <button type="button" onClick={signOut} className="mt-3 w-full rounded-lg px-3 py-2 text-left text-sm text-red-300 hover:bg-red-500/10">Keluar</button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="hidden h-16 items-center justify-between border-b border-cinema-700/70 px-7 md:flex">
          <p className="text-sm text-slate-400">Sistem pemesanan BIOSKOIN</p>
          <a href="/" className="text-sm text-blue-300 hover:text-blue-200">Lihat situs pelanggan ↗</a>
        </div>
        <main className="min-w-0 p-4 sm:p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
