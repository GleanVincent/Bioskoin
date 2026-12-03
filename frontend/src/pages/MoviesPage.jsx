import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import MovieGrid from '../components/MovieGrid'
import { SearchBar } from '../components/UI'
import { getMovies, getUpcomingMovies, searchTmdbMovies } from '../services/catalogService'
import { isMovieCurrentlyShowing } from '../utils/bookingRules'

export default function MoviesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [nowPlaying, setNowPlaying] = useState([])
  const [upcoming, setUpcoming] = useState([])
  const [searchState, setSearchState] = useState({ query: '', items: null })
  const [genre, setGenre] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const search = searchParams.get('q') || ''
  const activeTab = searchParams.get('tab') === 'upcoming' ? 'upcoming' : 'now_playing'

  useEffect(() => {
    let active = true
    Promise.all([getMovies(), getUpcomingMovies()])
      .then(([playingData, upcomingData]) => {
        if (!active) return
        setNowPlaying(playingData.filter((movie) => isMovieCurrentlyShowing(movie)))
        setUpcoming(upcomingData)
      })
      .catch(() => { if (active) setError('Daftar film gagal dimuat. Coba muat ulang halaman.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    const q = search.trim()
    if (!q) return undefined
    searchTmdbMovies(q)
      .then((items) => { if (active) setSearchState({ query: q, items }) })
      .catch(() => { if (active) setSearchState({ query: q, items: null }) })
    return () => { active = false }
  }, [search])

  const trimmedQuery = search.trim()
  const searchResults = trimmedQuery && searchState.query === trimmedQuery ? searchState.items : null

  const sourceList = useMemo(
    () => (trimmedQuery
      ? (searchResults ?? [...nowPlaying, ...upcoming])
      : (activeTab === 'upcoming' && upcoming.length ? upcoming : nowPlaying)),
    [activeTab, nowPlaying, searchResults, trimmedQuery, upcoming],
  )

  const genres = useMemo(
    () => [...new Set(sourceList.flatMap((movie) => movie.genre))].sort((a, b) => a.localeCompare(b)),
    [sourceList],
  )

  const filteredMovies = useMemo(() => {
    const query = trimmedQuery.toLocaleLowerCase('id-ID')
    return sourceList.filter((movie) =>
      (movie.category === 'upcoming' || isMovieCurrentlyShowing(movie)) &&
      (!query || movie.title.toLocaleLowerCase('id-ID').includes(query) || searchResults) &&
      (!genre || movie.genre.includes(genre)),
    )
  }, [genre, searchResults, sourceList, trimmedQuery])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 md:px-6 md:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-blue-300">Katalog Film Indonesia</p>
          <h1 className="mt-1 text-2xl font-bold md:text-3xl">Daftar Film</h1>
        </div>
        {!trimmedQuery && upcoming.length > 0 && (
          <div className="inline-flex rounded-full border border-white/[0.08] bg-cinema-900/90 p-1">
            {[
              { id: 'now_playing', label: 'Sedang Tayang' },
              { id: 'upcoming', label: 'Akan Tayang' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setGenre(''); updateParam('tab', tab.id === 'upcoming' ? 'upcoming' : '') }}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${activeTab === tab.id ? 'cinema-active-pill text-white' : 'border-transparent text-slate-400 hover:text-white'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <SearchBar
          value={search}
          onChange={(q) => updateParam('q', q)}
          onSubmit={(q) => updateParam('q', q)}
          className="w-full sm:max-w-md"
        />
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
