import { useContext } from 'react'
import { BookingContext } from './bookingContextStore'

export function useBooking() {
  const context = useContext(BookingContext)
  if (!context) throw new Error('useBooking harus digunakan di dalam BookingProvider')
  return context
}
