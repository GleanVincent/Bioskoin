import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Spinner } from '../components'
import { getMovieById } from '../services/movieService'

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
      <button type="button" onClick={() => navigate(-1)} className="mb-6 text-sm text-slate-400 hover:text-white">← Kembali</button>
      <section className="grid gap-7 md:grid-cols-[minmax(220px,340px)_1fr] md:gap-10">
        <img src={movie.posterUrl} alt={`Poster film ${movie.title}`} className="mx-auto w-full max-w-sm rounded-2xl border border-cinema-700 object-cover shadow-2xl md:mx-0" />
        <div className="flex flex-col items-start justify-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-300">Detail Film</p>
          <h1 className="mt-2 text-3xl font-black md:text-5xl">{movie.title}</h1>
          <div className="mt-5 flex flex-wrap gap-2">
            {movie.genre.map((item) => <Badge key={item} tone="blue">{item}</Badge>)}
            <Badge>{movie.durationMinutes} menit</Badge>
            <Badge tone="gold">{movie.rating}</Badge>
          </div>
          <h2 className="mt-8 text-lg font-semibold">Sinopsis</h2>
          <p className="mt-2 max-w-2xl leading-7 text-slate-300">{movie.synopsis}</p>
          <Button className="mt-8" onClick={() => navigate(`/film/${encodeURIComponent(movie.id)}/jadwal`)}>
            Pesan Tiket
          </Button>
        </div>
      </section>
    </div>
  )
}
