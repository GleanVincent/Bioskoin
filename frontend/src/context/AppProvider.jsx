import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { USE_MOCK } from '../services/api'
import * as authService from '../services/authService'
import { AuthContext, BookingContext, ToastContext } from './hooks'

const toastStyles = {
  success: 'border-green-500/40 bg-cinema-900/95 text-green-200 backdrop-blur',
  error: 'border-red-500/40 bg-cinema-900/95 text-red-200 backdrop-blur',
  warning: 'border-amber-400/40 bg-cinema-900/95 text-amber-200 backdrop-blur',
  info: 'border-blue-accent/40 bg-cinema-900/95 text-blue-200 backdrop-blur',
}

function ToastProvider({ children }) {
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

function AuthProvider({ children }) {
  const [user, setUser] = useState(authService.getStoredUser)

  const refreshUser = useCallback(async () => {
    if (USE_MOCK || typeof localStorage === 'undefined' || !localStorage.getItem('bioskoin_token')) {
      return null
    }
    try {
      const freshUser = await authService.getMe()
      if (freshUser) {
        authService.saveCurrentUser(freshUser)
        setUser(freshUser)
      }
      return freshUser
    } catch {
      return null
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const handleUnauthorized = () => setUser(null)
    window.addEventListener('bioskoin:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('bioskoin:unauthorized', handleUnauthorized)
  }, [])

  useEffect(() => {
    if (USE_MOCK || typeof localStorage === 'undefined' || !localStorage.getItem('bioskoin_token')) {
      return undefined
    }
    let active = true
    authService.getMe()
      .then((freshUser) => {
        if (!active || !freshUser) return
        authService.saveCurrentUser(freshUser)
        setUser(freshUser)
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const login = async (email, password) => {
    const session = await authService.login(email, password)
    authService.saveSession(session)
    setUser(session.user)
    return session.user
  }

  const register = async ({ name, email, password }) => {
    const session = await authService.register({ name, email, password })
    authService.saveSession(session)
    setUser(session.user)
    return session.user
  }

  const logout = () => {
    authService.logout()
    setUser(null)
  }

  const updatePoints = (amount) => {
    if (!user || user.points + amount < 0) throw new Error('Saldo poin tidak mencukupi')
    const updatedUser = { ...user, points: user.points + amount }
    authService.updateMockPoints(user.id, updatedUser.points)
    authService.saveCurrentUser(updatedUser)
    setUser(updatedUser)
  }

  const updateProfile = async ({ name, email }) => {
    if (!user) throw new Error('Silakan masuk terlebih dahulu')
    const updatedUser = await authService.updateProfile(user.id, { name, email })
    authService.saveCurrentUser(updatedUser)
    setUser(updatedUser)
    return updatedUser
  }

  const changePassword = async ({ currentPassword, newPassword }) => {
    if (!user) throw new Error('Silakan masuk terlebih dahulu')
    return authService.changePassword(user.id, { currentPassword, newPassword })
  }

  return (
    <AuthContext.Provider value={{
      user,
      role: user?.role || null,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      refreshUser,
      updatePoints,
      updateProfile,
      changePassword,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

function BookingProvider({ children }) {
  const [schedule, setSchedule] = useState(null)
  const [seats, setSeats] = useState([])
  const [selectionError, setSelectionError] = useState('')
  const [appliedPromo, setAppliedPromo] = useState(null)
  const [pointsToUse, setPointsToUse] = useState(0)
  const [checkoutDraft, setCheckoutDraft] = useState(null)

  const selectSchedule = useCallback((nextSchedule) => {
    setSchedule(nextSchedule)
    setSeats([])
    setSelectionError('')
    setAppliedPromo(null)
    setPointsToUse(0)
    setCheckoutDraft(null)
  }, [])

  const toggleSeat = useCallback((seatId) => {
    if (seats.includes(seatId)) {
      setSelectionError('')
      setAppliedPromo(null)
      setPointsToUse(0)
      setCheckoutDraft(null)
      setSeats(seats.filter((seat) => seat !== seatId))
    } else if (seats.length >= 6) {
      setSelectionError('Maksimal 6 kursi per pesanan')
    } else {
      setSelectionError('')
      setAppliedPromo(null)
      setPointsToUse(0)
      setCheckoutDraft(null)
      setSeats([...seats, seatId])
    }
  }, [seats])

  const clearBooking = useCallback(() => {
    setSchedule(null)
    setSeats([])
    setSelectionError('')
    setAppliedPromo(null)
    setPointsToUse(0)
    setCheckoutDraft(null)
  }, [])

  const value = useMemo(() => ({
    schedule,
    seats,
    selectionError,
    appliedPromo,
    pointsToUse,
    checkoutDraft,
    subtotal: (schedule?.price || 0) * seats.length,
    selectSchedule,
    toggleSeat,
    setAppliedPromo,
    setPointsToUse,
    setCheckoutDraft,
    clearBooking,
  }), [appliedPromo, checkoutDraft, clearBooking, pointsToUse, schedule, seats, selectionError, selectSchedule, toggleSeat])

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>
}

export function AppProvider({ children }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <BookingProvider>{children}</BookingProvider>
      </AuthProvider>
    </ToastProvider>
  )
}
