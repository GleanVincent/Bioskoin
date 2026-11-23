import { afterEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { cancelBooking, createBooking, getBookedSeats, getBookingByCode } from './bookingService.js'

describe('mock booking persistence', () => {
  afterEach(() => {
    delete globalThis.localStorage
  })

  it('saves a paid booking and marks its seats occupied', async () => {
    const storage = new Map()
    globalThis.localStorage = {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    }

    const booking = await createBooking({
      userId: 'test-user',
      schedule: { id: 'schedule-test' },
      seats: ['A1', 'A2'],
      total: 100000,
      paymentMethod: 'QRIS_SIMULASI',
    })

    assert.equal(booking.status, 'dibayar')
    assert.equal((await getBookingByCode(booking.code)).code, booking.code)
    assert.deepEqual(await getBookedSeats('schedule-test'), ['A1', 'A2'])
  })

  it('cancels a future booking, refunds half the ticket subtotal in points, and frees seats', async () => {
    const storage = new Map()
    globalThis.localStorage = {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    }
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
    const date = [
      tomorrow.getFullYear(),
      String(tomorrow.getMonth() + 1).padStart(2, '0'),
      String(tomorrow.getDate()).padStart(2, '0'),
    ].join('-')

    const booking = await createBooking({
      userId: 'test-user',
      schedule: { id: 'schedule-cancel-test', date, time: '23:59' },
      seats: ['B5'],
      subtotal: 100000,
      total: 70000,
    })
    assert.deepEqual(await getBookedSeats('schedule-cancel-test'), ['B5'])

    const result = await cancelBooking(booking)

    assert.equal(result.booking.status, 'dibatalkan')
    assert.equal(result.refundedPoints, 50000)
    assert.deepEqual(await getBookedSeats('schedule-cancel-test'), [])
  })
})
