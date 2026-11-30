import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)
export const BookingContext = createContext(null)
export const ToastContext = createContext(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider')
  return context
}

export function useBooking() {
  const context = useContext(BookingContext)
  if (!context) throw new Error('useBooking harus digunakan di dalam BookingProvider')
  return context
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast harus digunakan di dalam ToastProvider')
  return context
}
