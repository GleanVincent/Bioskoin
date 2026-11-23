export default function Card({ children, className = '', ...props }) {
  return (
    <article
      className={`rounded-xl border border-cinema-700/70 bg-cinema-900 p-5 shadow-lg shadow-black/20 ${className}`}
      {...props}
    >
      {children}
    </article>
  )
}
