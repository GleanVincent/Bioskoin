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

  return (
    <div className="min-h-screen bg-cinema-950 pb-20 text-slate-100 lg:pb-0">
      <header className="sticky top-0 z-40 border-b border-cinema-700/70 bg-cinema-950/95 backdrop-blur print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">
          <NavLink to="/" className="text-lg font-black tracking-[0.2em] text-blue-accent">
            BIOSKOIN
          </NavLink>

          <nav className="hidden items-center gap-1 lg:flex">
            {desktopNav.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm transition ${isActive ? 'bg-blue-accent/15 text-blue-300' : 'text-slate-300 hover:bg-cinema-800'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <span className="max-w-36 truncate text-sm text-slate-300">{user?.name}</span>
            <button type="button" onClick={handleLogout} className="rounded-lg border border-cinema-700 px-3 py-2 text-sm text-slate-300 hover:border-blue-accent hover:text-white">
              Keluar
            </button>
          </div>

          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-lg border border-cinema-700 lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Menu navigasi"
          >
            {menuOpen ? '×' : '☰'}
          </button>
        </div>

        {menuOpen && (
          <nav className="border-t border-cinema-700 px-4 py-3 lg:hidden">
            {[...desktopNav, { label: 'Keluar', path: '/logout' }].map((item) =>
              item.path === '/logout' ? (
                <button key={item.path} type="button" onClick={handleLogout} className="block w-full rounded-lg px-3 py-3 text-left text-red-400">
                  {item.label}
                </button>
              ) : (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => `block rounded-lg px-3 py-3 ${isActive ? 'bg-blue-accent/15 text-blue-300' : 'text-slate-300'}`}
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

      <nav className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t border-cinema-700 bg-cinema-900/95 px-1 backdrop-blur lg:hidden print:hidden">
        {mobileNav.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-[11px] ${isActive ? 'text-blue-300' : 'text-slate-500'}`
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
