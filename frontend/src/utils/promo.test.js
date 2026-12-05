import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { applyPromoCode, calculatePromoDiscount } from './promo.js'

const promos = [
  { id: 'promo-1', code: 'HEMAT20', name: 'Senin Hemat', type: 'discount', value: 20, minSeats: 1, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Potongan 20%' },
  { id: 'promo-2', code: 'POTONG15', name: 'Potongan Rp15.000', type: 'discount-amount', value: 15000, minSeats: 2, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Potongan langsung Rp15.000, minimal 2 kursi' },
  { id: 'promo-3', code: 'DUO50', name: 'Bundling Berdua', type: 'bundling', value: 50000, minSeats: 2, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Setiap 2 tiket hanya Rp50.000' },
  { id: 'promo-4', code: 'BOGO', name: 'Buy 1 Get 1', type: 'buy-one-get-one', value: 1, minSeats: 2, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Beli 1 tiket, gratis 1 tiket' },
  { id: 'promo-5', code: 'BUY2GET1', name: 'Buy 2 Get 1', type: 'buy-two-get-one', value: 1, minSeats: 3, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Beli 2 tiket, gratis 1 tiket' },
  { id: 'promo-6', code: 'NEWYEAR', name: 'Promo Tahun Baru', type: 'discount', value: 10, minSeats: 1, validFrom: '2026-01-01', validUntil: '2026-01-31', description: 'Potongan 10% (sudah berakhir)' },
]

const now = new Date(2026, 10, 23, 12, 0, 0)
const getPromo = (code) => promos.find((promo) => promo.code === code)

describe('promo calculations', () => {
  it('calculates percentage and nominal discounts', () => {
    assert.equal(calculatePromoDiscount(getPromo('HEMAT20'), 100000, 2), 20000)
    assert.equal(calculatePromoDiscount(getPromo('POTONG15'), 100000, 2), 15000)
  })

  it('calculates bundling and free-ticket discounts', () => {
    assert.equal(calculatePromoDiscount(getPromo('DUO50'), 100000, 2), 50000)
    assert.equal(calculatePromoDiscount(getPromo('BOGO'), 150000, 3), 50000)
    assert.equal(calculatePromoDiscount(getPromo('BUY2GET1'), 150000, 3), 50000)
  })

  it('returns a clear error for an unknown promo code', () => {
    const result = applyPromoCode('SALAH', promos, { subtotal: 100000, seatCount: 2, now })
    assert.equal(result.valid, false)
    assert.equal(result.message, 'Kode promo tidak ditemukan.')
  })

  it('rejects expired promos', () => {
    const result = applyPromoCode('NEWYEAR', promos, { subtotal: 100000, seatCount: 1, now })
    assert.equal(result.valid, false)
    assert.equal(result.message, 'Masa berlaku promo sudah berakhir.')
  })

  it('rejects promos when minimum seat count is not met', () => {
    const result = applyPromoCode('BUY2GET1', promos, { subtotal: 50000, seatCount: 1, now })
    assert.equal(result.valid, false)
    assert.equal(result.message, 'Promo ini minimal untuk 3 kursi.')
  })

  it('validates ISO timestamp promo dates and active flag from backend', () => {
    const isoPromo = {
      id: 'p-iso',
      code: 'ISO10',
      name: 'Iso Promo',
      type: 'discount',
      value: 10,
      minSeats: 1,
      validFrom: new Date(now.getTime() - 60_000).toISOString(),
      validUntil: new Date(now.getTime() + 60_000).toISOString(),
      active: true,
    }
    assert.equal(applyPromoCode('ISO10', [isoPromo], { subtotal: 100000, seatCount: 1, now }).valid, true)
    assert.equal(
      applyPromoCode('ISO10', [{ ...isoPromo, active: false }], { subtotal: 100000, seatCount: 1, now }).valid,
      false,
    )
  })
})
