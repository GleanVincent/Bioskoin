import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Card, MovieGrid, SearchBar, Spinner } from '../components'
import { getMovies } from '../services/movieService'
import { getPromos } from '../services/promoService'
import { useAuth } from '../context/useAuth'

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [movies, setMovies] = useState([])
  const [promos, setPromos] = useState([])
  const [search, setSearch] = useState('')
  const [promoIndex, setPromoIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([getMovies(), getPromos()])
      .then(([movieData, promoData]) => {
        if (!active) return
        setMovies(movieData)
        setPromos(promoData)
      })
      .catch(() => {
        if (active) setError('Konten belum dapat dimuat. Silakan coba lagi.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const featuredMovie = movies[0]
  const visibleMovies = movies.slice(0, 4)
  const activePromo = promos[promoIndex]

  const submitSearch = (query) => {
    navigate(`/film${query ? `?q=${encodeURIComponent(query)}` : ''}`)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-10">
      <section className="mb-6">
        <p className="text-sm text-slate-400">Halo, {user?.name}</p>
        <h1 className="mt-1 text-2xl font-bold md:text-3xl">Mau nonton apa hari ini?</h1>
        <SearchBar
          value={search}
          onChange={setSearch}
          onSubmit={submitSearch}
          className="mt-5 max-w-2xl"
        />
      </section>

      {error && <p role="alert" className="mb-5 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      <section aria-label="Film unggulan" className="relative mb-10 overflow-hidden rounded-2xl border border-cinema-700 bg-cinema-900">
        {loading ? (
          <div className="grid min-h-72 place-items-center md:min-h-96"><Spinner label="Memuat film unggulan..." /></div>
        ) : featuredMovie ? (
          <div className="grid md:min-h-[25rem] md:grid-cols-[1.1fr_0.9fr]">
            <img src={featuredMovie.posterUrl} alt={`Poster ${featuredMovie.title}`} className="absolute inset-0 h-full w-full object-cover opacity-20 md:opacity-30" />
            <div className="relative flex flex-col justify-center p-6 md:p-12">
              <Badge tone="blue" className="w-fit">UNGGULAN MINGGU INI</Badge>
              <h2 className="mt-5 max-w-xl text-3xl font-black md:text-5xl">{featuredMovie.title}</h2>
              <p className="mt-3 text-sm text-slate-300">{featuredMovie.genre.join(' · ')} <span className="mx-1">•</span> {featuredMovie.durationMinutes} menit <span className="mx-1">•</span> {featuredMovie.rating}</p>
              <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300 md:text-base">{featuredMovie.synopsis}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to={`/film/${featuredMovie.id}`}><Button>Lihat detail film</Button></Link>
                <Link to="/film"><Button variant="secondary">Jelajahi film</Button></Link>
              </div>
            </div>
            <div className="relative hidden items-center justify-center p-8 md:flex">
              <img src={featuredMovie.posterUrl} alt="" className="max-h-80 rounded-xl shadow-2xl shadow-black/50" />
            </div>
          </div>
        ) : (
          <div className="p-8 text-slate-400">Film unggulan tidak tersedia.</div>
        )}
      </section>

      <section className="mb-10">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-blue-300">Pilih tontonanmu</p>
            <h2 className="mt-1 text-xl font-bold md:text-2xl">Sedang Tayang</h2>
          </div>
          <Link to="/film" className="text-sm font-semibold text-blue-300 hover:text-blue-200">Lihat semua</Link>
        </div>
        <MovieGrid movies={visibleMovies} loading={loading} />
      </section>

      <section aria-label="Promo BIOSKOIN" className="mb-4">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-blue-300">Jangan lewatkan</p>
            <h2 className="mt-1 text-xl font-bold md:text-2xl">Promo BIOSKOIN</h2>
          </div>
          {promos.length > 1 && (
            <div className="flex gap-2">
              <button type="button" aria-label="Promo sebelumnya" onClick={() => setPromoIndex((promoIndex - 1 + promos.length) % promos.length)} className="grid h-9 w-9 place-items-center rounded-full border border-cinema-700 hover:border-blue-accent">←</button>
              <button type="button" aria-label="Promo berikutnya" onClick={() => setPromoIndex((promoIndex + 1) % promos.length)} className="grid h-9 w-9 place-items-center rounded-full border border-cinema-700 hover:border-blue-accent">→</button>
            </div>
          )}
        </div>
        {activePromo ? (
          <Card className="flex min-h-36 flex-col justify-between gap-4 bg-gradient-to-r from-vintage-crimson/10 to-cinema-900 md:flex-row md:items-center">
            <div>
              <Badge tone="gold">{activePromo.code}</Badge>
              <h3 className="mt-3 text-xl font-bold">{activePromo.name}</h3>
              <p className="mt-1 text-sm text-slate-400">{activePromo.description}</p>
            </div>
            <div className="flex gap-1">
              {promos.map((promo, index) => (
                <button key={promo.id} type="button" aria-label={`Pilih promo ${promo.name}`} onClick={() => setPromoIndex(index)} className={`h-2 rounded-full transition-all ${index === promoIndex ? 'w-6 bg-blue-accent' : 'w-2 bg-slate-600'}`} />
              ))}
            </div>
          </Card>
        ) : (
          <Card><p className="text-sm text-slate-400">Belum ada promo tersedia.</p></Card>
        )}
      </section>
    </div>
  )
}
