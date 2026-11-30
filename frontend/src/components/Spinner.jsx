export default function Spinner({ label = 'Memuat', size = 'md', className = '' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' }

  return (
    <span className={`inline-flex items-center gap-2 ${size === 'sm' ? 'text-current' : 'text-slate-300'} ${className}`} role="status">
      <span className={`animate-spin rounded-full border-2 ${size === 'sm' ? 'border-current/30 border-t-current' : 'border-cinema-700 border-t-blue-accent'} ${sizes[size]}`} />
      {label && <span className="text-sm">{label}</span>}
    </span>
  )
}
