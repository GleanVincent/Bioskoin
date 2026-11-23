export default function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="Tutup modal"
        className="absolute inset-0 bg-black/75"
        onClick={onClose}
      />
      <section className="relative w-full max-w-lg rounded-xl border border-cinema-700 bg-cinema-900 shadow-2xl">
        <header className="flex items-center justify-between border-b border-cinema-700 px-5 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" className="text-slate-400 hover:text-white" onClick={onClose} aria-label="Tutup">
            X
          </button>
        </header>
        <div className="p-5">{children}</div>
        {footer && <footer className="border-t border-slate-800 px-5 py-4">{footer}</footer>}
      </section>
    </div>
  )
}
