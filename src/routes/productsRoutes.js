import { Router } from 'express'

import {
  getProductById,
  listProducts,
} from '../controllers/productsController.js'

const productsRouter = Router()

productsRouter.get('/products', listProducts)
productsRouter.get('/products/:id', getProductById)

export { productsRouter }
