export default function Card({ children, className = '', ...props }) {
  return (
    <article
      className={`rounded-2xl border border-cinema-700/80 bg-cinema-900/95 p-5 shadow-xl shadow-black/30 ${className}`}
      {...props}
    >
      {children}
    </article>
  )
}
