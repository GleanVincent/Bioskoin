import AppError from './AppError.js'

export const calculatePromoDiscount = (
  promo,
  { subtotal, seatCount, now = new Date() },
) => {
  if (!promo || promo.aktif !== true) {
    throw new AppError('Kode promo tidak ditemukan atau tidak aktif', 400)
  }

  const validFrom = new Date(promo.berlakuDari).getTime()
  const validUntil = new Date(promo.berlakuSampai).getTime()
  if (
    !Number.isFinite(validFrom) ||
    !Number.isFinite(validUntil) ||
    now.getTime() < validFrom ||
    now.getTime() > validUntil
  ) {
    throw new AppError('Promo belum berlaku atau sudah kedaluwarsa', 400)
  }
  if (seatCount < promo.minKursi) {
    throw new AppError(`Promo berlaku minimal untuk ${promo.minKursi} kursi`, 400)
  }

  const hargaSatuan = seatCount > 0 ? subtotal / seatCount : 0
  let discount

  switch (promo.tipe) {
    case 'potongan_persen':
    case 'bundling':
      discount = Math.floor((subtotal * promo.nilai) / 100)
      break
    case 'potongan_nominal':
      discount = Math.min(subtotal, promo.nilai)
      break
    case 'buy1get1':
      discount = Math.floor(seatCount / 2) * hargaSatuan
      break
    case 'buy2get1':
      discount = Math.floor(seatCount / 3) * hargaSatuan
      break
    default:
      throw new AppError('Jenis promo tidak didukung', 400)
  }

  return Math.min(subtotal, Math.max(0, Math.floor(discount)))
}
