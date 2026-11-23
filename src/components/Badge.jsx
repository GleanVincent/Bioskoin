export default function Badge({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-slate-800 text-slate-300',
    gold: 'bg-gold-500/15 text-gold-600',
    blue: 'bg-blue-accent/15 text-blue-300',
    success: 'bg-success-500/15 text-green-400',
    danger: 'bg-danger-500/15 text-red-400',
  }

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  )
}
