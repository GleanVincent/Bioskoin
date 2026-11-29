import { Router } from 'express'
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

const router = Router()
const adminOnly = [protect, authorize('admin')]

router.get('/', asyncHandler(listSchedules))
router.post('/', ...adminOnly, asyncHandler(createSchedule))
router.get('/:id/seats', asyncHandler(getScheduleSeats))
router.get('/:id', asyncHandler(getSchedule))
router.put('/:id', ...adminOnly, asyncHandler(updateSchedule))
router.patch('/:id', ...adminOnly, asyncHandler(updateSchedule))
router.delete('/:id', ...adminOnly, asyncHandler(deleteSchedule))

export default router
