import { productsRouter } from './productsRoutes.js'
import { customersRouter } from './customersRoutes.js'
import { ordersRouter } from './ordersRoutes.js'
import { categoriesRouter } from './categoriesRoutes.js'
import paymentsRouter from './paymentsRouter.js'

export const registerRoutes = app => {
  app.use(productsRouter)
  app.use(categoriesRouter)
  app.use(customersRouter)
  app.use(ordersRouter)
  app.use(paymentsRouter)
}
