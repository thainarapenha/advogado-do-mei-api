
import { database } from '../infra/database.js'

const orderColumns = `
  id,
  customer_id,
  status,
  total_amount,
  created_at,
  updated_at
`

const orderItemColumns = `
  id,
  order_id,
  product_id,
  product_title,
  unit_price,
  subtotal,
  created_at
`

export const findProductsForOrder = async (client, productIds) => {
  const query = `
    SELECT id, title, price, file_path, is_active
    FROM products
    WHERE id = ANY($1::integer[]) AND is_active = TRUE
    ORDER BY id ASC
  `

  return client.query(query, [productIds])
}

export const findBundleConflicts = async (client, productIds) => {
  const query = `
    SELECT bundle_product_id, component_product_id
    FROM product_bundle_items
    WHERE bundle_product_id = ANY($1::integer[])
      AND component_product_id = ANY($1::integer[])
  `

  return client.query(query, [productIds])
}

export const createOrder = async (client, customerId, totalAmount) => {
  const query = `
    INSERT INTO orders (customer_id, status, total_amount)
    VALUES ($1, 'pending', $2)
    RETURNING ${orderColumns}
  `

  return client.query(query, [customerId, totalAmount])
}

export const createOrderItem = async (client, item) => {
  const query = `
    INSERT INTO order_items
      (order_id, product_id, product_title, unit_price, subtotal, file_path)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING ${orderItemColumns}
  `

  const parameters = [
    item.orderId,
    item.productId,
    item.productTitle,
    item.unitPrice,
    item.subtotal,
    item.deliveryUrl,
  ]

  return client.query(query, parameters)
}

export const findOrdersByCustomerId = async (customerId) => {
  const query = `
    SELECT id, status, total_amount, created_at
    FROM orders
    WHERE customer_id = $1
    ORDER BY created_at DESC, id DESC
  `

  return database.query(query, [customerId])
}

export const findOrderByIdAndCustomerId = async (orderId, customerId) => {
  const query = `
    SELECT id, status, total_amount, created_at, updated_at
    FROM orders
    WHERE id = $1 AND customer_id = $2
  `

  return database.query(query, [orderId, customerId])
}

export const findOrderItemsByOrderId = async (orderId) => {
  const query = `
    SELECT ${orderItemColumns}
    FROM order_items
    WHERE order_id = $1
    ORDER BY id ASC
  `

  return database.query(query, [orderId])
}
