import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isBookingOpen, isMovieCurrentlyShowing, isScheduleAvailableForMovie } from './bookingRules.js'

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

describe('movie showUntil visibility', () => {
  const now = new Date(2026, 11, 3, 13, 0, 0)

  it('allows active movies with no showUntil or showUntil today/future', () => {
    assert.equal(isMovieCurrentlyShowing({ status: 'tayang', showUntil: '' }, now), true)
    assert.equal(isMovieCurrentlyShowing({ status: 'tayang', showUntil: '2026-12-03' }, now), true)
    assert.equal(isMovieCurrentlyShowing({ status: 'tayang', showUntil: '2026-12-10' }, now), true)
  })

  it('hides movies when inactive or past showUntil', () => {
    assert.equal(isMovieCurrentlyShowing({ status: 'nonaktif', showUntil: '2026-12-10' }, now), false)
    assert.equal(isMovieCurrentlyShowing({ status: 'tayang', showUntil: '2026-12-02' }, now), false)
  })

  it('checks schedule dates against movie showUntil', () => {
    const movie = { status: 'tayang', showUntil: '2026-12-05' }
    assert.equal(isScheduleAvailableForMovie(movie, { date: '2026-12-05' }), true)
    assert.equal(isScheduleAvailableForMovie(movie, { date: '2026-12-06' }), false)
  })
})
