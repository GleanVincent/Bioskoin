import { Link } from 'react-router-dom'
import Badge from './Badge'
import Card from './Card'

export default function MovieCard({ movie }) {
  return (
    <Link to={`/film/${movie.id}`} className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-accent">
      <Card className="h-full overflow-hidden p-0 transition duration-200 group-hover:-translate-y-1 group-hover:border-blue-accent/70">
        <div className="aspect-[2/3] overflow-hidden bg-cinema-800">
          <img
            src={movie.posterUrl}
            alt={`Poster film ${movie.title}`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          />
        </div>
        <div className="space-y-2.5 p-4">
          <div className="flex items-start justify-between gap-2">
            <h2 className="line-clamp-1 font-semibold text-slate-100 group-hover:text-blue-300">
              {movie.title}
            </h2>
            <Badge tone="blue">{movie.rating}</Badge>
          </div>
          <p className="line-clamp-1 text-sm text-slate-400">{movie.genre.join(' · ')}</p>
          <p className="text-xs text-slate-500">{movie.durationMinutes} menit</p>
        </div>
      </Card>
    </Link>
  )
}
