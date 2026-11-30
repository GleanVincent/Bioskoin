export default function Button({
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
  const sizes = {
    sm: 'h-9 px-3 text-sm',
    md: 'h-11 px-5 text-sm',
    lg: 'h-13 px-6 text-base',
  }
  const shapes = {
    default: 'rounded-xl',
    pill: 'rounded-full',
  }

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
