const localDateKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const calculatePromoDiscount = (promo, subtotal, seatCount) => {
  if (!promo || subtotal <= 0 || seatCount <= 0) return 0

  const unitPrice = subtotal / seatCount
  let discount = 0

  switch (promo.type) {
    case 'discount':
      discount = Math.round(subtotal * Number(promo.value) / 100)
      break
    case 'discount-amount':
      discount = Number(promo.value)
      break
    case 'bundling': {
      const bundles = Math.floor(seatCount / 2)
      const unbundledSeats = seatCount % 2
      const bundleTotal = bundles * Number(promo.value) + unbundledSeats * unitPrice
      discount = subtotal - bundleTotal
      break
    }
    case 'buy-one-get-one':
      discount = Math.floor(seatCount / 2) * unitPrice
      break
    case 'buy-two-get-one':
      discount = Math.floor(seatCount / 3) * unitPrice
      break
    default:
      return 0
  }

  return Math.max(0, Math.min(Math.round(discount), subtotal))
}

export const validatePromo = (promo, { seatCount, now = new Date() }) => {
  if (!promo) return { valid: false, message: 'Kode promo tidak ditemukan.' }
  if (promo.active === false) return { valid: false, message: 'Promo sedang tidak aktif.' }
  const today = localDateKey(now)

  if (promo.validFrom) {
    if (String(promo.validFrom).includes('T')) {
      if (now.getTime() < new Date(promo.validFrom).getTime()) {
        return { valid: false, message: 'Promo belum berlaku.' }
      }
    } else if (today < promo.validFrom) {
      return { valid: false, message: 'Promo belum berlaku.' }
    }
  }
  if (promo.validUntil) {
    if (String(promo.validUntil).includes('T')) {
      if (now.getTime() > new Date(promo.validUntil).getTime()) {
        return { valid: false, message: 'Masa berlaku promo sudah berakhir.' }
      }
    } else if (today > promo.validUntil) {
      return { valid: false, message: 'Masa berlaku promo sudah berakhir.' }
    }
  }
  if (seatCount < (promo.minSeats || 1)) {
    return {
      valid: false,
      message: `Promo ini minimal untuk ${promo.minSeats || 1} kursi.`,
    }
  }

  return { valid: true, message: '' }
}

export const applyPromoCode = (code, promos, { subtotal, seatCount, now = new Date() }) => {
  const promo = promos.find(
    (item) => item.code.toLowerCase() === String(code).trim().toLowerCase(),
  )

  const validation = validatePromo(promo, { seatCount, now })
  if (!validation.valid) {
    return { valid: false, promo: null, discount: 0, message: validation.message }
  }

  return {
    valid: true,
    promo,
    discount: calculatePromoDiscount(promo, subtotal, seatCount),
    message: 'Promo berhasil digunakan.',
  }
}
