export const promos = [
  { id: 'promo-1', code: 'HEMAT20', name: 'Senin Hemat', type: 'discount', value: 20, minSeats: 1, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Potongan 20%' },
  { id: 'promo-2', code: 'POTONG15', name: 'Potongan Rp15.000', type: 'discount-amount', value: 15000, minSeats: 2, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Potongan langsung Rp15.000, minimal 2 kursi' },
  { id: 'promo-3', code: 'DUO50', name: 'Bundling Berdua', type: 'bundling', value: 50000, minSeats: 2, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Setiap 2 tiket hanya Rp50.000' },
  { id: 'promo-4', code: 'BOGO', name: 'Buy 1 Get 1', type: 'buy-one-get-one', value: 1, minSeats: 2, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Beli 1 tiket, gratis 1 tiket' },
  { id: 'promo-5', code: 'BUY2GET1', name: 'Buy 2 Get 1', type: 'buy-two-get-one', value: 1, minSeats: 3, validFrom: '2026-01-01', validUntil: '2027-12-31', description: 'Beli 2 tiket, gratis 1 tiket' },
  { id: 'promo-6', code: 'NEWYEAR', name: 'Promo Tahun Baru', type: 'discount', value: 10, minSeats: 1, validFrom: '2026-01-01', validUntil: '2026-01-31', description: 'Potongan 10% (sudah berakhir)' },
]
