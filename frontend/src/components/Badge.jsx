export default function Badge({ children, tone = 'neutral', className = '' }) {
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
