import Promo from '../models/Promo.js'
import AppError from '../utils/AppError.js'
import { prepareCheckout } from '../utils/checkout.js'
import {
  assertObjectId,
  ensureBody,
  rejectUnknownFields,
  requireNumber,
  requireText,
  sendSuccess,
} from '../utils/resourceUtils.js'

const typeToDatabase = {
  discount: 'potongan_persen',
  'discount-amount': 'potongan_nominal',
  bundling: 'bundling',
  'buy-one-get-one': 'buy1get1',
  'buy-two-get-one': 'buy2get1',
}
const typeToApi = Object.fromEntries(
  Object.entries(typeToDatabase).map(([apiType, databaseType]) => [databaseType, apiType]),
)
const allowedTypes = Object.keys(typeToDatabase)
const fields = [
  'code',
  'name',
  'type',
  'value',
  'minSeats',
  'validFrom',
  'validUntil',
  'description',
  'active',
]

const promoResponse = (promo) => ({
  id: promo._id.toString(),
  code: promo.kode,
  name: promo.nama,
  type: typeToApi[promo.tipe],
  value: promo.nilai,
  minSeats: promo.minKursi,
  validFrom: promo.berlakuDari.toISOString(),
  validUntil: promo.berlakuSampai.toISOString(),
  description: promo.deskripsi || '',
  active: promo.aktif,
})

const parseDate = (value, label) => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new AppError(`${label} wajib berupa tanggal ISO`, 400)
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw new AppError(`${label} tidak valid`, 400)
  return date
}

const validatePromo = (body, current) => {
  ensureBody(body)
  rejectUnknownFields(body, fields)
  if (current && Object.keys(body).length === 0) {
    throw new AppError('Isi minimal satu field promo yang akan diubah', 400)
  }

  const value = {
    kode: current?.kode || '',
    nama: current?.nama || '',
    tipe: current?.tipe || '',
    nilai: current?.nilai,
    minKursi: current?.minKursi,
    berlakuDari: current?.berlakuDari,
    berlakuSampai: current?.berlakuSampai,
    deskripsi: current?.deskripsi || '',
    aktif: current?.aktif ?? true,
  }
  if ('code' in body) value.kode = requireText(body.code, 'Kode promo', { max: 40 }).toUpperCase()
  if ('name' in body) value.nama = requireText(body.name, 'Nama promo', { max: 150 })
  if ('type' in body) {
    if (!allowedTypes.includes(body.type)) {
      throw new AppError(`Jenis promo harus salah satu dari: ${allowedTypes.join(', ')}`, 400)
    }
    value.tipe = typeToDatabase[body.type]
  }
  if ('value' in body) {
    value.nilai = requireNumber(body.value, 'Nilai promo', { min: 0, max: 100000000 })
  }
  if ('minSeats' in body) {
    value.minKursi = requireNumber(body.minSeats, 'Minimal kursi', { min: 1, max: 6, integer: true })
  }
  if ('validFrom' in body) value.berlakuDari = parseDate(body.validFrom, 'Tanggal mulai promo')
  if ('validUntil' in body) value.berlakuSampai = parseDate(body.validUntil, 'Tanggal akhir promo')
  if ('description' in body) {
    value.deskripsi = body.description === ''
      ? ''
      : requireText(body.description, 'Deskripsi promo', { max: 1000 })
  }
  if ('active' in body) {
    if (typeof body.active !== 'boolean') throw new AppError('active harus berupa boolean', 400)
    value.aktif = body.active
  }

  if (
    !value.kode ||
    !value.nama ||
    !value.tipe ||
    value.nilai === undefined ||
    !value.minKursi ||
    !value.berlakuDari ||
    !value.berlakuSampai
  ) {
    throw new AppError('Kode, nama, jenis, nilai, minimal kursi, dan masa berlaku wajib diisi', 400)
  }
  if (value.berlakuSampai <= value.berlakuDari) {
    throw new AppError('Tanggal akhir promo harus setelah tanggal mulai', 400)
  }
  if (['potongan_persen', 'bundling'].includes(value.tipe) && value.nilai > 100) {
    throw new AppError('Nilai promo persentase maksimal 100', 400)
  }
  return value
}

const visiblePromoFilter = (req) =>
  req.user?.role === 'admin' ? {} : { aktif: true }

export const listPromos = async (req, res) => {
  const promos = await Promo.find(visiblePromoFilter(req)).sort({ kode: 1 })
  return sendSuccess(res, 200, 'Daftar promo berhasil diambil', promos.map(promoResponse))
}

export const getPromo = async (req, res) => {
  const kode = requireText(req.params.code, 'Kode promo', { max: 40 }).toUpperCase()
  const promo = await Promo.findOne({ kode })
  if (!promo || (!promo.aktif && req.user?.role !== 'admin')) {
    throw new AppError('Promo tidak ditemukan', 404)
  }
  return sendSuccess(res, 200, 'Detail promo berhasil diambil', promoResponse(promo))
}

export const validatePromoCode = async (req, res) => {
  const quote = await prepareCheckout(req.body, req.user)
  if (!quote.promo || !quote.kodePromo) {
    throw new AppError('Kode promo wajib diisi', 400)
  }

  return sendSuccess(res, 200, 'Promo berhasil divalidasi', {
    code: quote.promo.kode,
    name: quote.promo.nama,
    seatCount: quote.kursi.length,
    subtotal: quote.subtotal,
    discount: quote.diskon,
    pointsUsed: quote.poinDipakai,
    total: quote.total,
  })
}

export const createPromo = async (req, res) => {
  const value = validatePromo(req.body, null)
  if (await Promo.exists({ kode: value.kode })) {
    throw new AppError('Kode promo sudah digunakan', 409)
  }
  const promo = await Promo.create(value)
  return sendSuccess(res, 201, 'Promo berhasil ditambahkan', promoResponse(promo))
}

export const updatePromo = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID promo')
  const promo = await Promo.findById(id)
  if (!promo) throw new AppError('Promo tidak ditemukan', 404)
  const value = validatePromo(req.body, promo)
  if (value.kode !== promo.kode && await Promo.exists({ kode: value.kode })) {
    throw new AppError('Kode promo sudah digunakan', 409)
  }
  Object.assign(promo, value)
  await promo.save()
  return sendSuccess(res, 200, 'Promo berhasil diperbarui', promoResponse(promo))
}

export const deletePromo = async (req, res) => {
  const id = assertObjectId(req.params.id, 'ID promo')
  const promo = await Promo.findById(id)
  if (!promo) throw new AppError('Promo tidak ditemukan', 404)
  await promo.deleteOne()
  return sendSuccess(res, 200, 'Promo berhasil dihapus', {
    id: promo._id.toString(),
    deleted: true,
  })
}
