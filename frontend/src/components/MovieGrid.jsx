import MovieCard from './MovieCard'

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
