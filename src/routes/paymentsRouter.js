import { Router } from 'express'
import { authenticateToken } from '../middlewares/authenticateToken.js'
import { createPixPayment } from '../controllers/paymentsController.js'

const paymentsRouter = Router()

paymentsRouter.post(
  '/orders/:orderId/payments/pix',
  authenticateToken,
  createPixPayment
)

export default paymentsRouter