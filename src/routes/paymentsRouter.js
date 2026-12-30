import { Router } from 'express'
import { authenticateToken } from '../middlewares/authenticateToken.js'
import {
  createPixPayment,
  getPayment,
} from '../controllers/paymentsController.js'

const paymentsRouter = Router()

paymentsRouter.post(
  '/orders/:orderId/payments/pix',
  authenticateToken,
  createPixPayment
)

paymentsRouter.get(
  '/payments/:id',
  authenticateToken,
  getPayment
)

export default paymentsRouter