export function Badge({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'border border-cinema-700 bg-cinema-800 text-slate-300',
    gold: 'border border-gold-500/25 bg-gold-500/15 text-gold-400',
    blue: 'border border-blue-accent/25 bg-blue-accent/15 text-blue-300',
    success: 'border border-success-500/25 bg-success-500/15 text-green-300',
    danger: 'border border-danger-500/25 bg-danger-500/15 text-red-300',
  }

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  )
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  shape = 'default',
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) {
  const variants = {
    primary: 'bg-blue-accent text-white shadow-lg shadow-blue-500/25 hover:bg-blue-400',
    secondary: 'border border-cinema-700 bg-cinema-800 text-slate-100 hover:border-blue-accent/60 hover:bg-cinema-800/80',
    danger: 'bg-danger-500 text-white shadow-lg shadow-red-500/20 hover:bg-red-400',
    ghost: 'text-slate-300 hover:bg-cinema-800 hover:text-white',
  }
  const sizes = { sm: 'h-9 px-3 text-sm', md: 'h-11 px-5 text-sm', lg: 'h-13 px-6 text-base' }
  const shapes = { default: 'rounded-xl', pill: 'rounded-full' }

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/70 disabled:cursor-not-allowed disabled:opacity-50 ${shapes[shape] || shapes.default} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Card({ children, className = '', ...props }) {
  return (
    <article
      className={`rounded-2xl border border-cinema-700/80 bg-cinema-900/95 p-5 shadow-xl shadow-black/30 ${className}`}
      {...props}
    >
      {children}
    </article>
  )
}

export function Input({ label, error, className = '', id, ...props }) {
  const inputId = id || props.name
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="mb-2 block text-sm font-medium text-slate-300">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`h-11 w-full rounded-xl border border-cinema-700 bg-cinema-950/75 px-3 text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-blue-accent focus:ring-2 focus:ring-blue-accent/20 ${error ? 'border-danger-500' : ''} ${className}`}
        {...props}
      />
      {error && <p className="mt-1.5 text-sm text-red-400">{error}</p>}
    </div>
  )
}

export function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" aria-label="Tutup modal" className="absolute inset-0 bg-black/75" onClick={onClose} />
      <section className="relative w-full max-w-lg rounded-2xl border border-cinema-700 bg-cinema-900 shadow-2xl shadow-black/60">
        <header className="flex items-center justify-between border-b border-cinema-700 px-5 py-4">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button type="button" className="text-slate-400 hover:text-white" onClick={onClose} aria-label="Tutup">×</button>
        </header>
        <div className="p-5">{children}</div>
        {footer && <footer className="border-t border-cinema-700 px-5 py-4">{footer}</footer>}
      </section>
    </div>
  )
}

export function Spinner({ label = 'Memuat', size = 'md', className = '' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' }
  return (
    <span className={`inline-flex items-center gap-2 ${size === 'sm' ? 'text-current' : 'text-slate-300'} ${className}`} role="status">
      <span className={`animate-spin rounded-full border-2 ${size === 'sm' ? 'border-current/30 border-t-current' : 'border-cinema-700 border-t-blue-accent'} ${sizes[size]}`} />
      {label && <span className="text-sm">{label}</span>}
    </span>
  )
}

export function SearchBar({ value, onChange, onSubmit, placeholder = 'Cari judul film...', className = '' }) {
  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit?.(value.trim())
  }

  return (
    <form onSubmit={handleSubmit} className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative min-w-0 flex-1">
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-slate-400" strokeWidth="2" aria-hidden="true">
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
