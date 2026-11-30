import { NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/useAuth'

const desktopNav = [
  { label: 'Beranda', path: '/' },
  { label: 'Film', path: '/film' },
  { label: 'Bioskop', path: '/bioskop' },
  { label: 'Pesanan Saya', path: '/pesanan' },
  { label: 'Poin', path: '/poin' },
  { label: 'Profil', path: '/profil' },
]

const mobileNav = [
  { label: 'Beranda', short: 'Beranda', path: '/', icon: '⌂' },
  { label: 'Film', short: 'Film', path: '/film', icon: '▣' },
  { label: 'Pesanan', short: 'Pesanan', path: '/pesanan', icon: '▤' },
  { label: 'Poin', short: 'Poin', path: '/poin', icon: '◆' },
  { label: 'Profil', short: 'Profil', path: '/profil', icon: '●' },
]

export default function MainLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = (user?.name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return (
    <div className="min-h-screen bg-cinema-950 pb-20 text-slate-100 lg:pb-0">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-cinema-950/85 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">
          <NavLink to="/" className="inline-flex items-center gap-2.5 text-lg font-black tracking-[0.18em] text-white transition hover:text-blue-300">
            <span className="grid h-8 w-8 place-items-center rounded-xl border border-blue-accent/40 bg-blue-accent/15 text-blue-300 shadow-[0_0_16px_rgba(46,150,243,0.22)]" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
                <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" />
                <path d="M13 6v12" strokeDasharray="2 2" />
              </svg>
            </span>
            <span>BIOS<span className="text-blue-400">KOIN</span></span>
          </NavLink>

          <nav className="hidden items-center gap-1 rounded-full border border-white/[0.06] bg-cinema-900/75 p-1 lg:flex">
            {desktopNav.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${isActive ? 'cinema-active-pill text-white' : 'border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-white'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <div className="flex items-center gap-2.5 rounded-full border border-white/[0.07] bg-cinema-900/80 py-1 pl-1.5 pr-3">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-blue-accent to-blue-700 text-xs font-bold text-white" aria-hidden="true">
                {initials}
              </span>
              <span className="max-w-32 truncate text-xs font-medium text-slate-200">{user?.name}</span>
            </div>
            <button type="button" onClick={handleLogout} className="rounded-full border border-cinema-700 bg-cinema-900/80 px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-blue-accent/70 hover:text-white">
              Keluar
            </button>
          </div>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full border border-cinema-700 bg-cinema-900 text-slate-200 transition hover:border-blue-accent/60 lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Menu navigasi"
          >
            {menuOpen ? '×' : '☰'}
          </button>
        </div>

        {menuOpen && (
          <nav className="border-t border-cinema-700 bg-cinema-950/95 px-4 py-3 lg:hidden">
            {[...desktopNav, { label: 'Keluar', path: '/logout' }].map((item) =>
              item.path === '/logout' ? (
                <button key={item.path} type="button" onClick={handleLogout} className="block w-full rounded-xl px-3 py-3 text-left text-red-400 hover:bg-red-500/10">
                  {item.label}
                </button>
              ) : (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => `block rounded-xl border px-3 py-3 ${isActive ? 'cinema-active-pill text-blue-100' : 'border-transparent text-slate-300'}`}
                >
                  {item.label}
                </NavLink>
              ),
            )}
          </nav>
        )}
      </header>

      <main>{children}</main>

      <footer className="hidden border-t border-cinema-700/70 px-6 py-8 text-center text-sm text-slate-500 lg:block print:hidden">
        © 2026 BIOSKOIN — Pemesanan tiket bioskop.
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t border-cinema-700 bg-cinema-950/95 px-1 backdrop-blur-md lg:hidden print:hidden">
        {mobileNav.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] transition ${isActive ? 'font-semibold text-blue-300' : 'text-slate-400'}`
            }
          >
            <span className="text-lg leading-none">{item.icon}</span>
            <span>{item.short}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
