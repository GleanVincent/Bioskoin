export default function Input({ label, error, className = '', id, ...props }) {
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
