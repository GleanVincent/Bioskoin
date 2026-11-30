export default function GenreFilter({ genres, value, onChange }) {
  return (
    <label className="flex items-center gap-3 text-sm text-slate-400">
      <span className="shrink-0">Genre</span>
      <select
        aria-label="Filter genre"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 min-w-36 rounded-full border border-cinema-700 bg-cinema-900/90 px-4 text-slate-100 outline-none transition focus:border-blue-accent"
      >
        <option value="">Semua genre</option>
        {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
      </select>
    </label>
  )
}
