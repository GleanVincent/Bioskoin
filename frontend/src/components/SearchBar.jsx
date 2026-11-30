import Button from './Button'

export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Cari judul film...',
  className = '',
}) {
  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit?.(value.trim())
  }

  return (
    <form onSubmit={handleSubmit} className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative min-w-0 flex-1">
        <svg
          viewBox="0 0 24 24"
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-slate-400"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          aria-label="Cari film"
          name="search"
          type="search"
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full rounded-full border border-cinema-700 bg-cinema-900/90 pl-10 pr-4 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-blue-accent focus:ring-2 focus:ring-blue-accent/20"
        />
      </div>
      <Button type="submit" shape="pill" className="shrink-0">Cari</Button>
    </form>
  )
}
