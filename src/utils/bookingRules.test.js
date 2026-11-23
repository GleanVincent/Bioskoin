import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isBookingOpen } from './bookingRules.js'

describe('isBookingOpen', () => {
  const now = new Date(2026, 10, 23, 12, 0, 0)

  it('allows booking when the show starts more than ten minutes later', () => {
    assert.equal(isBookingOpen({ date: '2026-11-23', time: '12:11' }, now), true)
  })

  it('allows booking at exactly ten minutes before the show', () => {
    assert.equal(isBookingOpen({ date: '2026-11-23', time: '12:10' }, now), true)
  })

  it('closes booking less than ten minutes before the show', () => {
    assert.equal(isBookingOpen({ date: '2026-11-23', time: '12:09' }, now), false)
  })

  it('closes booking for a show that has already started', () => {
    assert.equal(isBookingOpen({ date: '2026-11-23', time: '11:59' }, now), false)
  })

  it('closes booking when schedule date or time is invalid', () => {
    assert.equal(isBookingOpen({ date: 'not-a-date', time: 'later' }, now), false)
  })
})
