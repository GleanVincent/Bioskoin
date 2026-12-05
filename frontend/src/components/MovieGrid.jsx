import { Link } from 'react-router-dom'
import { createMoviePosterPlaceholder } from '../utils/posterPlaceholder'
import { Card } from './UI'

export function MovieCard({ movie }) {
  const posterSrc = movie.posterUrl || createMoviePosterPlaceholder(movie.title)
  const badgeText = movie.tmdbScore > 0
    ? `★ ${movie.tmdbScore}`
    : typeof movie.rating === 'number'
      ? `★ ${movie.rating}`
      : movie.rating

  return (
    <Link to={`/film/${movie.id}`} className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-accent">
      <Card className="h-full overflow-hidden border-white/[0.07] p-0 transition duration-200 group-hover:-translate-y-1 group-hover:border-blue-accent/60 group-hover:shadow-[0_16px_34px_rgba(46,150,243,0.14)]">
        <div className="relative aspect-[2/3] overflow-hidden bg-cinema-800">
          <img
            src={posterSrc}
            alt={`Poster film ${movie.title}`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-cinema-900 via-cinema-900/40 to-transparent" aria-hidden="true" />
          {movie.category === 'upcoming' && (
            <span className="absolute left-3 top-3 rounded-full border border-blue-accent/40 bg-blue-accent/90 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white shadow">
              Akan Tayang
            </span>
          )}
          {badgeText !== undefined && badgeText !== '' && (
            <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-cinema-950/80 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-blue-200 backdrop-blur-md">
              {badgeText}
            </span>
          )}
        </div>
        <div className="space-y-1.5 p-4">
          <h2 className="line-clamp-1 font-semibold text-white transition group-hover:text-blue-300">{movie.title}</h2>
          <p className="line-clamp-1 text-sm text-slate-400">{movie.genre.join(' · ')}</p>
          <p className="text-xs text-slate-500">
            {movie.category === 'upcoming' && movie.releaseDate
              ? `Rilis ${movie.releaseDate}`
              : `${movie.durationMinutes} menit`}
          </p>
        </div>
      </Card>
    </Link>
  )
}

function MovieSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-cinema-700/70 bg-cinema-900">
      <div className="aspect-[2/3] animate-pulse bg-cinema-800" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-cinema-800" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-cinema-800" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-cinema-800" />
      </div>
    </div>
  )
}

export default function MovieGrid({ movies, loading = false }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => <MovieSkeleton key={index} />)}
      </div>
    )
  }

  if (!movies.length) {
    return (
      <div className="rounded-xl border border-dashed border-cinema-700 px-5 py-14 text-center">
        <p className="text-lg font-semibold">Film tidak ditemukan</p>
        <p className="mt-2 text-sm text-slate-400">Coba ubah kata pencarian atau filter genre.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
      {movies.map((movie) => <MovieCard key={movie.id} movie={movie} />)}
    </div>
  )
}
