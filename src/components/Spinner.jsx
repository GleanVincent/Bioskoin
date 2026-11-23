export default function Spinner({ label = 'Memuat', size = 'md' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-10 w-10' }

  return (
    <span className="inline-flex items-center gap-2 text-slate-400" role="status">
      <span className={`animate-spin rounded-full border-2 border-cinema-700 border-t-blue-accent ${sizes[size]}`} />
      {label && <span className="text-sm">{label}</span>}
    </span>
  )
}
