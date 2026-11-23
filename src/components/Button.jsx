export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  ...props
}) {
  const variants = {
    primary: 'bg-blue-accent text-white shadow-lg shadow-blue-500/20 hover:bg-blue-400',
    secondary: 'border border-slate-700 bg-cinema-800 text-slate-100 hover:bg-cinema-800/80',
    danger: 'bg-danger-500 text-white hover:bg-red-400',
    ghost: 'text-slate-300 hover:bg-cinema-800',
  }
  const sizes = {
    sm: 'h-9 px-3 text-sm',
    md: 'h-11 px-5 text-sm',
    lg: 'h-13 px-6 text-base',
  }

  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
