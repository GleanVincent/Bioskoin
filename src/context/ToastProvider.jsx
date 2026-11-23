import { useCallback, useEffect, useRef, useState } from 'react'
import { ToastContext } from './ToastContext'

const toastStyles = {
  success: 'border-antique-brass/50 bg-soft-beige text-deep-espresso',
  error: 'border-vintage-crimson/40 bg-soft-beige text-vintage-crimson',
  warning: 'border-antique-brass/50 bg-soft-beige text-deep-espresso',
  info: 'border-vintage-crimson/30 bg-soft-beige text-deep-espresso',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timers = useRef(new Map())

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback((message, type = 'success', duration = 3500) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((current) => [...current, { id, message, type }])
    timers.current.set(id, setTimeout(() => dismiss(id), duration))
    return id
  }, [dismiss])

  useEffect(() => () => {
    timers.current.forEach((timer) => clearTimeout(timer))
    timers.current.clear()
  }, [])

  return (
    <ToastContext.Provider value={{ notify, dismiss }}>
      {children}
      <div className="pointer-events-none fixed right-3 top-3 z-[100] flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-2 sm:right-5 sm:top-5" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start justify-between gap-4 rounded-xl border p-4 text-sm shadow-xl ${toastStyles[toast.type] || toastStyles.info}`}
          >
            <p>{toast.message}</p>
            <button type="button" aria-label="Tutup notifikasi" onClick={() => dismiss(toast.id)} className="shrink-0 text-current opacity-70 hover:opacity-100">×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
