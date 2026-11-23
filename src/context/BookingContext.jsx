import { useCallback, useMemo, useState } from 'react'
import { BookingContext } from './bookingContextStore'

export function BookingProvider({ children }) {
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
