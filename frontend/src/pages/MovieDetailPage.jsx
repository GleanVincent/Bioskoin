import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Spinner } from '../components/UI'
import { getMovieById } from '../services/catalogService'

export default function MovieDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [result, setResult] = useState({ id: null, movie: null, error: '' })

  useEffect(() => {
    let active = true
    getMovieById(id)
      .then((data) => { if (active) setResult({ id, movie: data, error: '' }) })
      .catch(() => { if (active) setResult({ id, movie: null, error: 'Detail film gagal dimuat. Silakan coba lagi.' }) })
    return () => { active = false }
  }, [id])

  const loading = result.id !== id
  const movie = result.id === id ? result.movie : null
  const error = result.id === id ? result.error : ''

  if (loading) {
    return <div className="grid min-h-96 place-items-center"><Spinner label="Memuat detail film..." /></div>
  }

  if (error) {
    return <div role="alert" className="mx-auto my-12 max-w-3xl rounded-xl bg-red-500/10 p-5 text-red-300">{error}</div>
  }

  if (!movie) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Film tidak ditemukan</h1>
        <Link to="/film" className="mt-4 inline-block text-blue-300">Kembali ke daftar film</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 md:px-6 md:py-12">
      <button type="button" onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-2 rounded-full border border-cinema-700 bg-cinema-900/80 px-4 py-1.5 text-sm text-slate-300 transition hover:border-blue-accent/60 hover:text-white">
        ← Kembali
      </button>
      <section className="grid gap-8 rounded-3xl border border-white/[0.08] bg-cinema-900/65 p-6 shadow-2xl shadow-black/40 md:grid-cols-[minmax(220px,320px)_1fr] md:p-10">
        <div className="relative mx-auto w-full max-w-sm md:mx-0">
          <div className="absolute -inset-3 rounded-3xl bg-blue-accent/15 blur-2xl" aria-hidden="true" />
          <img src={movie.posterUrl} alt={`Poster film ${movie.title}`} className="relative w-full rounded-2xl border border-white/10 object-cover shadow-2xl" />
        </div>
        <div className="flex flex-col items-start justify-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-300">Detail Film</p>
          <h1 className="mt-2 text-3xl font-black text-white md:text-5xl">{movie.title}</h1>
          <div className="mt-5 flex flex-wrap gap-2">
            {movie.genre.map((item) => <Badge key={item} tone="blue">{item}</Badge>)}
          </div>
          <p className="mt-6 max-w-2xl leading-7 text-slate-300">{movie.synopsis}</p>
          <div className="mt-7 grid w-full max-w-md grid-cols-3 gap-4 border-y border-white/[0.08] py-4">
            <div>
              <p className="text-xs text-slate-500">Rating Usia</p>
              <p className="mt-1 text-lg font-bold text-white">{movie.rating}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Durasi</p>
              <p className="mt-1 text-lg font-bold text-white">{movie.durationMinutes} <span className="text-xs font-normal text-slate-400">mnt</span></p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Genre Utama</p>
              <p className="mt-1 truncate text-lg font-bold text-white">{movie.genre[0] || '—'}</p>
            </div>
          </div>
          <Button shape="pill" className="mt-8 shadow-[0_0_24px_rgba(46,150,243,0.3)]" onClick={() => navigate(`/film/${encodeURIComponent(movie.id)}/jadwal`)}>
            Pesan Tiket
          </Button>
        </div>
      </section>
    </div>
  )
}
