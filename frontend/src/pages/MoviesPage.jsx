import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import MovieGrid from '../components/MovieGrid'
import { SearchBar } from '../components/UI'
import { getMovies } from '../services/catalogService'

export default function MoviesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [movies, setMovies] = useState([])
  const [genre, setGenre] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getMovies()
      .then((data) => { if (active) setMovies(data) })
      .catch(() => { if (active) setError('Daftar film gagal dimuat. Coba muat ulang halaman.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const search = searchParams.get('q') || ''

  const genres = useMemo(
    () => [...new Set(movies.flatMap((movie) => movie.genre))].sort((a, b) => a.localeCompare(b)),
    [movies],
  )
  const filteredMovies = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id-ID')
    return movies.filter((movie) =>
      (!query || movie.title.toLocaleLowerCase('id-ID').includes(query)) &&
      (!genre || movie.genre.includes(genre)),
    )
  }, [genre, movies, search])

  const submitSearch = (query) => {
    const next = new URLSearchParams(searchParams)
    if (query) next.set('q', query)
    else next.delete('q')
    setSearchParams(next, { replace: true })
  }

  const updateSearch = (query) => {
    const next = new URLSearchParams(searchParams)
    if (query) next.set('q', query)
    else next.delete('q')
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 md:px-6 md:py-10">
      <header className="mb-7">
        <p className="text-sm text-blue-300">Temukan film favorit</p>
        <h1 className="mt-1 text-2xl font-bold md:text-3xl">Daftar Film</h1>
      </header>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <SearchBar value={search} onChange={updateSearch} onSubmit={submitSearch} className="w-full sm:max-w-md" />
        <label className="flex items-center gap-3 text-sm text-slate-400">
          <span className="shrink-0">Genre</span>
          <select
            aria-label="Filter genre"
            value={genre}
            onChange={(event) => setGenre(event.target.value)}
            className="h-10 min-w-36 rounded-full border border-cinema-700 bg-cinema-900/90 px-4 text-slate-100 outline-none transition focus:border-blue-accent"
          >
            <option value="">Semua genre</option>
            {genres.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">{error}</div>
      ) : (
        <>
          {!loading && <p className="mb-4 text-sm text-slate-500">{filteredMovies.length} film ditemukan</p>}
          <MovieGrid movies={filteredMovies} loading={loading} />
        </>
      )}
    </div>
  )
}
