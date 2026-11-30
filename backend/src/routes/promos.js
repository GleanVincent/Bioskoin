import { Router } from 'express'
import { body, param } from 'express-validator'
import { prepareCheckout } from '../booking.js'
import {
  AppError,
  assertObjectId,
  asyncHandler,
  ensureBody,
  rejectUnknownFields,
  requireNumber,
  requireText,
  sendSuccess,
} from '../helpers.js'
import { adminOnly, authorize, optionalProtect, protect, validateRequest } from '../middleware.js'
import { Promo } from '../models.js'

const router = Router()
const typeToDatabase = {
  discount: 'potongan_persen',
  'discount-amount': 'potongan_nominal',
  bundling: 'bundling',
  'buy-one-get-one': 'buy1get1',
  'buy-two-get-one': 'buy2get1',
}
const typeToApi = Object.fromEntries(Object.entries(typeToDatabase).map(([api, db]) => [db, api]))
const allowedTypes = Object.keys(typeToDatabase)
const fields = ['code', 'name', 'type', 'value', 'minSeats', 'validFrom', 'validUntil', 'description', 'active']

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
  if (typeof value !== 'string' || value.trim() === '') throw new AppError(`${label} wajib berupa tanggal ISO`, 400)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw new AppError(`${label} tidak valid`, 400)
  return date
}

const validatePromo = (bodyData, current) => {
  ensureBody(bodyData)
  rejectUnknownFields(bodyData, fields)
  if (current && Object.keys(bodyData).length === 0) {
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
  if ('code' in bodyData) value.kode = requireText(bodyData.code, 'Kode promo', { max: 40 }).toUpperCase()
  if ('name' in bodyData) value.nama = requireText(bodyData.name, 'Nama promo', { max: 150 })
  if ('type' in bodyData) {
    if (!allowedTypes.includes(bodyData.type)) throw new AppError(`Jenis promo harus salah satu dari: ${allowedTypes.join(', ')}`, 400)
    value.tipe = typeToDatabase[bodyData.type]
  }
  if ('value' in bodyData) value.nilai = requireNumber(bodyData.value, 'Nilai promo', { min: 0, max: 100000000 })
  if ('minSeats' in bodyData) value.minKursi = requireNumber(bodyData.minSeats, 'Minimal kursi', { min: 1, max: 6, integer: true })
  if ('validFrom' in bodyData) value.berlakuDari = parseDate(bodyData.validFrom, 'Tanggal mulai promo')
  if ('validUntil' in bodyData) value.berlakuSampai = parseDate(bodyData.validUntil, 'Tanggal akhir promo')
  if ('description' in bodyData) {
    value.deskripsi = bodyData.description === '' ? '' : requireText(bodyData.description, 'Deskripsi promo', { max: 1000 })
  }
  if ('active' in bodyData) {
    if (typeof bodyData.active !== 'boolean') throw new AppError('active harus berupa boolean', 400)
    value.aktif = bodyData.active
  }

  if (!value.kode || !value.nama || !value.tipe || value.nilai === undefined || !value.minKursi || !value.berlakuDari || !value.berlakuSampai) {
    throw new AppError('Kode, nama, jenis, nilai, minimal kursi, dan masa berlaku wajib diisi', 400)
  }
  if (value.berlakuSampai <= value.berlakuDari) throw new AppError('Tanggal akhir promo harus setelah tanggal mulai', 400)
  if (['potongan_persen', 'bundling'].includes(value.tipe) && value.nilai > 100) {
    throw new AppError('Nilai promo persentase maksimal 100', 400)
  }
  return value
}

const promoBody = [
  body('code').optional().isString().withMessage('code harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 40 }).withMessage('code harus 1-40 karakter'),
  body('name').optional().isString().withMessage('name harus berupa teks').bail()
    .trim().isLength({ min: 1, max: 150 }).withMessage('name harus 1-150 karakter'),
  body('type').optional().isIn(allowedTypes).withMessage('type promo tidak valid'),
  body('value').optional().isFloat({ min: 0, max: 100000000 }).withMessage('value harus angka antara 0 dan 100000000'),
  body('minSeats').optional().isInt({ min: 1, max: 6 }).withMessage('minSeats harus bilangan bulat antara 1 dan 6'),
  body('validFrom').optional().isISO8601().withMessage('validFrom harus berupa tanggal ISO'),
  body('validUntil').optional().isISO8601().withMessage('validUntil harus berupa tanggal ISO'),
  body('description').optional().isString().withMessage('description harus berupa teks').bail()
    .isLength({ max: 1000 }).withMessage('description maksimal 1000 karakter'),
  body('active').optional().isBoolean({ strict: true }).withMessage('active harus berupa boolean'),
]
const idParam = [param('id').isMongoId().withMessage('ID promo tidak valid')]

router.get('/', optionalProtect, asyncHandler(async (req, res) => {
  const filter = req.user?.role === 'admin' ? {} : { aktif: true }
  const promos = await Promo.find(filter).sort({ kode: 1 })
  return sendSuccess(res, 200, 'Daftar promo berhasil diambil', promos.map(promoResponse))
}))

router.post(
  '/validate',
  protect,
  authorize('pelanggan'),
  validateRequest({
    body: [
      body('scheduleId').isMongoId().withMessage('ID jadwal tidak valid'),
      body('kursi').isArray({ min: 1, max: 6 }).withMessage('kursi harus berisi 1-6 item'),
      body('kursi.*').isString().withMessage('Kode kursi harus berupa teks'),
      body('kodePromo').optional({ values: 'null' }).isString().withMessage('kodePromo harus berupa teks'),
      body('gunakanPoin').optional().isInt({ min: 0 }).withMessage('gunakanPoin harus bilangan bulat positif atau nol'),
    ],
  }),
  asyncHandler(async (req, res) => {
    const quote = await prepareCheckout(req.body, req.user)
    if (!quote.promo || !quote.kodePromo) throw new AppError('Kode promo wajib diisi', 400)
    return sendSuccess(res, 200, 'Promo berhasil divalidasi', {
      code: quote.promo.kode,
      name: quote.promo.nama,
      seatCount: quote.kursi.length,
      subtotal: quote.subtotal,
      discount: quote.diskon,
      pointsUsed: quote.poinDipakai,
      total: quote.total,
    })
  }),
)

router.get(
  '/:code',
  optionalProtect,
  validateRequest({
    params: [param('code').isString().withMessage('Kode promo harus berupa teks').bail().isLength({ min: 1, max: 40 }).withMessage('Kode promo harus 1-40 karakter')],
  }),
  asyncHandler(async (req, res) => {
    const kode = requireText(req.params.code, 'Kode promo', { max: 40 }).toUpperCase()
    const promo = await Promo.findOne({ kode })
    if (!promo || (!promo.aktif && req.user?.role !== 'admin')) throw new AppError('Promo tidak ditemukan', 404)
    return sendSuccess(res, 200, 'Detail promo berhasil diambil', promoResponse(promo))
  }),
)

router.post('/', ...adminOnly, validateRequest({ body: promoBody }), asyncHandler(async (req, res) => {
  const value = validatePromo(req.body, null)
  if (await Promo.exists({ kode: value.kode })) throw new AppError('Kode promo sudah digunakan', 409)
  const promo = await Promo.create(value)
  return sendSuccess(res, 201, 'Promo berhasil ditambahkan', promoResponse(promo))
}))

const updatePromo = asyncHandler(async (req, res) => {
  const promo = await Promo.findById(assertObjectId(req.params.id, 'ID promo'))
  if (!promo) throw new AppError('Promo tidak ditemukan', 404)
  const value = validatePromo(req.body, promo)
  if (value.kode !== promo.kode && await Promo.exists({ kode: value.kode })) {
    throw new AppError('Kode promo sudah digunakan', 409)
  }
  Object.assign(promo, value)
  await promo.save()
  return sendSuccess(res, 200, 'Promo berhasil diperbarui', promoResponse(promo))
})

router.put('/:id', ...adminOnly, validateRequest({ params: idParam, body: promoBody }), updatePromo)
router.patch('/:id', ...adminOnly, validateRequest({ params: idParam, body: promoBody }), updatePromo)

router.delete('/:id', ...adminOnly, validateRequest({ params: idParam }), asyncHandler(async (req, res) => {
  const promo = await Promo.findById(assertObjectId(req.params.id, 'ID promo'))
  if (!promo) throw new AppError('Promo tidak ditemukan', 404)
  await promo.deleteOne()
  return sendSuccess(res, 200, 'Promo berhasil dihapus', { id: promo._id.toString(), deleted: true })
}))

export default router
