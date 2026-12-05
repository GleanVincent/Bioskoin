import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Modal, Spinner } from '../components/UI'
import { createMoviePosterPlaceholder } from '../utils/posterPlaceholder'
import { getMovieById } from '../services/catalogService'
import { isMovieCurrentlyShowing } from '../utils/bookingRules'

export default function MovieDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [result, setResult] = useState({ id: null, movie: null, error: '' })
  const [trailerOpen, setTrailerOpen] = useState(false)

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

  const releaseYear = movie.releaseDate ? movie.releaseDate.slice(0, 4) : ''
  const movieActive = isMovieCurrentlyShowing(movie)

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 md:px-6 md:py-12">
      <button type="button" onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-2 rounded-full border border-cinema-700 bg-cinema-900/80 px-4 py-1.5 text-sm text-slate-300 transition hover:border-blue-accent/60 hover:text-white">
        ← Kembali
      </button>

      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-cinema-900/75 shadow-2xl shadow-black/40">
        {movie.backdropUrl && (
          <>
            <img src={movie.backdropUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" aria-hidden="true" />
            <div className="absolute inset-0 bg-gradient-to-r from-cinema-950 via-cinema-950/90 to-cinema-900/70" aria-hidden="true" />
          </>
        )}

        <div className="relative grid gap-8 p-6 md:grid-cols-[minmax(220px,300px)_1fr] md:p-10">
          <div className="relative mx-auto w-full max-w-xs md:mx-0">
            <div className="absolute -inset-3 rounded-3xl bg-blue-accent/15 blur-2xl" aria-hidden="true" />
            <div className="relative">
              <img src={movie.posterUrl || createMoviePosterPlaceholder(movie.title)} alt={`Poster film ${movie.title}`} className="aspect-[2/3] w-full rounded-2xl border border-white/10 object-cover shadow-2xl" />
              {movie.trailerKey && (
                <button
                  type="button"
                  onClick={() => setTrailerOpen(true)}
                  aria-label="Putar trailer YouTube"
                  className="absolute -bottom-4 left-1/2 grid h-12 w-12 -translate-x-1/2 place-items-center rounded-full bg-blue-accent text-white shadow-[0_0_24px_rgba(46,150,243,0.75)] transition hover:scale-105 hover:bg-blue-400"
                >
                  <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col items-start justify-center">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-300">
              Detail Film {releaseYear ? `· ${releaseYear}` : ''}
            </p>
            <h1 className="mt-2 text-3xl font-black text-white md:text-5xl">{movie.title}</h1>
            <div className="mt-4 flex flex-wrap gap-2">
              {movie.genre.map((item) => <Badge key={item} tone="blue">{item}</Badge>)}
            </div>
            <p className="mt-5 max-w-2xl leading-7 text-slate-300">{movie.synopsis}</p>

            <div className="mt-6 grid w-full max-w-lg grid-cols-3 gap-4 border-y border-white/[0.08] py-4">
              <div>
                <p className="text-xs text-slate-500">{movie.tmdbScore > 0 ? 'Skor TMDB' : typeof movie.rating === 'number' ? 'Rating' : 'Rating Usia'}</p>
                <p className="mt-1 text-lg font-bold text-white">
                  {movie.tmdbScore > 0 ? `${movie.tmdbScore}/10` : typeof movie.rating === 'number' ? `${movie.rating}/10` : movie.rating}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Durasi</p>
                <p className="mt-1 text-lg font-bold text-white">{movie.durationMinutes} <span className="text-xs font-normal text-slate-400">mnt</span></p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{typeof movie.rating === 'number' ? 'Status' : 'Kategori Usia'}</p>
                <p className="mt-1 text-lg font-bold text-white">{typeof movie.rating === 'number' ? (movie.status === 'nonaktif' ? 'Nonaktif' : 'Tayang') : movie.rating}</p>
              </div>
            </div>

            {movie.actors?.length > 0 && (
              <div className="mt-6 w-full">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pemeran Utama</p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {movie.actors.map((actor) => (
                    <div key={actor.id} className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-cinema-950/70 py-1 pl-1 pr-3">
                      {actor.photoUrl ? (
                        <img src={actor.photoUrl} alt={actor.name} className="h-7 w-7 rounded-full object-cover" />
                      ) : (
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-cinema-800 text-[10px] font-bold text-blue-300">
                          {actor.name[0]}
                        </span>
                      )}
                      <span className="text-xs font-medium text-slate-200">{actor.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                shape="pill"
                disabled={!movieActive}
                className="shadow-[0_0_24px_rgba(46,150,243,0.3)]"
                onClick={() => navigate(`/film/${encodeURIComponent(movie.id)}/jadwal`)}
              >
                {movieActive ? 'Pesan Tiket' : 'Masa Tayang Berakhir'}
              </Button>
              {movie.trailerKey && (
                <Button variant="secondary" shape="pill" onClick={() => setTrailerOpen(true)}>
                  ▶ Tonton Trailer
                </Button>
              )}
              {movie.showUntil && (
                <span className="text-xs text-slate-400">
                  {movieActive ? `Tayang s.d. ${movie.showUntil}` : `Berakhir pada ${movie.showUntil}`}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      <Modal open={trailerOpen} onClose={() => setTrailerOpen(false)} title={`Trailer — ${movie.title}`}>
        {movie.trailerKey && (
          <div className="aspect-video overflow-hidden rounded-xl bg-black">
            <iframe
              title={`Trailer ${movie.title}`}
              src={`https://www.youtube.com/embed/${movie.trailerKey}?autoplay=1`}
              className="h-full w-full"
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
      </Modal>
    </div>
  )
}
