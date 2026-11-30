import { Link } from 'react-router-dom'
import Card from './Card'

export default function MovieCard({ movie }) {
  return (
    <Link to={`/film/${movie.id}`} className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-accent">
      <Card className="h-full overflow-hidden border-white/[0.07] p-0 transition duration-200 group-hover:-translate-y-1 group-hover:border-blue-accent/60 group-hover:shadow-[0_16px_34px_rgba(46,150,243,0.14)]">
        <div className="relative aspect-[2/3] overflow-hidden bg-cinema-800">
          <img
            src={movie.posterUrl}
            alt={`Poster film ${movie.title}`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-cinema-900 via-cinema-900/40 to-transparent" aria-hidden="true" />
          <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-cinema-950/80 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-blue-200 backdrop-blur-md">
            {movie.rating}
          </span>
        </div>
        <div className="space-y-1.5 p-4">
          <h2 className="line-clamp-1 font-semibold text-white transition group-hover:text-blue-300">
            {movie.title}
          </h2>
          <p className="line-clamp-1 text-sm text-slate-400">{movie.genre.join(' · ')}</p>
          <p className="text-xs text-slate-500">{movie.durationMinutes} menit</p>
        </div>
      </Card>
    </Link>
  )
}
