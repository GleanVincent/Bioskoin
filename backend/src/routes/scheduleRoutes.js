import { Router } from 'express'
import { body, param, query } from 'express-validator'
import {
  createSchedule,
  deleteSchedule,
  getSchedule,
  getScheduleSeats,
  listSchedules,
  updateSchedule,
} from '../controllers/scheduleController.js'
import authorize from '../middlewares/authorize.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'
import { validateRequest } from '../middlewares/validateRequest.js'

const router = Router()
const adminOnly = [protect, authorize('admin')]

router.get(
  '/',
  validateRequest({
    query: [
      query('movieId').optional().isMongoId().withMessage('ID film tidak valid'),
      query('cinemaId').optional().isMongoId().withMessage('ID bioskop tidak valid'),
      query('date').optional().isISO8601({ strict: true, strictSeparator: true })
        .withMessage('date harus berformat YYYY-MM-DD'),
    ],
  }),
  asyncHandler(listSchedules),
)
const scheduleBody = [
  body('movieId').optional().isMongoId().withMessage('ID film tidak valid'),
  body('cinemaId').optional().isMongoId().withMessage('ID bioskop tidak valid'),
  body('studioId').optional().isMongoId().withMessage('ID studio tidak valid'),
  body('date').optional().isISO8601({ strict: true, strictSeparator: true })
    .withMessage('date harus berformat YYYY-MM-DD'),
  body('time').optional().matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('time harus berformat HH:mm'),
  body('price').optional().isFloat({ min: 0, max: 10000000 })
    .withMessage('price harus angka antara 0 dan 10000000'),
]
router.post(
  '/',
  ...adminOnly,
  validateRequest({ body: scheduleBody }),
  asyncHandler(createSchedule),
)
router.get(
  '/:id/seats',
  validateRequest({ params: [param('id').isMongoId().withMessage('ID jadwal tidak valid')] }),
  asyncHandler(getScheduleSeats),
)
router.get(
  '/:id',
  validateRequest({ params: [param('id').isMongoId().withMessage('ID jadwal tidak valid')] }),
  asyncHandler(getSchedule),
)
router.put(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID jadwal tidak valid')],
    body: scheduleBody,
  }),
  asyncHandler(updateSchedule),
)
router.patch(
  '/:id',
  ...adminOnly,
  validateRequest({
    params: [param('id').isMongoId().withMessage('ID jadwal tidak valid')],
    body: scheduleBody,
  }),
  asyncHandler(updateSchedule),
)
router.delete(
  '/:id',
  ...adminOnly,
  validateRequest({ params: [param('id').isMongoId().withMessage('ID jadwal tidak valid')] }),
  asyncHandler(deleteSchedule),
)

export default router
