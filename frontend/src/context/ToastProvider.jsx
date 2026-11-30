import { useCallback, useEffect, useRef, useState } from 'react'
import { ToastContext } from './contexts'

const toastStyles = {
  success: 'border-green-500/40 bg-cinema-900/95 text-green-200 backdrop-blur',
  error: 'border-red-500/40 bg-cinema-900/95 text-red-200 backdrop-blur',
  warning: 'border-amber-400/40 bg-cinema-900/95 text-amber-200 backdrop-blur',
  info: 'border-blue-accent/40 bg-cinema-900/95 text-blue-200 backdrop-blur',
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
      <div className="pointer-events-none fixed right-3 top-3 z-[100] flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-2 sm:right-5 sm:top-20" aria-live="polite">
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
