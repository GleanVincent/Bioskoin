import { Router } from 'express'
import getDevStats from '../controllers/devStatsController.js'
import authorize from '../middlewares/authorize.js'
import protect from '../middlewares/protect.js'
import asyncHandler from '../utils/asyncHandler.js'

const router = Router()

router.get('/stats', asyncHandler(getDevStats))
router.get('/admin-check', protect, authorize('admin'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Akses admin berhasil diverifikasi',
    data: { authorized: true },
  })
})

export default router
