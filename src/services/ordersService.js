
import { database } from '../infra/database.js'

import {
  createOrder,
  createOrderItem,
  findProductsForOrder,
  findBundleConflicts,
  findOrderByIdAndCustomerId,
  findOrderItemsByOrderId,
  findOrdersByCustomerId,
} from '../repositories/ordersRepository.js'

const maximumPostgresInteger = 2147483647
const maximumNumericCents = 9999999999n
const integerPattern = /^[1-9]\d*$/
const moneyPattern = /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/

export class OrderValidationError extends Error {}

export class ProductNotFoundError extends Error {}

const isPositiveInteger = (value) => {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 && value <= maximumPostgresInteger
  }

  return typeof value === 'string' && integerPattern.test(value)
    && Number(value) <= maximumPostgresInteger
}

const parseMoneyToCents = (value) => {
  const normalizedValue = String(value)

  if (!moneyPattern.test(normalizedValue)) {
    throw new Error('Invalid monetary value returned by database.')
  }

  const [whole, fraction = ''] = normalizedValue.split('.')
  const cents = BigInt(`${whole}${fraction.padEnd(2, '0')}`)

  if (cents > maximumNumericCents) {
    throw new Error('Monetary value exceeds the order limit.')
  }

  return cents
}

const centsToMoney = (cents) => {
  if (cents > maximumNumericCents) {
    throw new Error('Order total exceeds the database limit.')
  }

  const whole = cents / 100n
  const fraction = String(cents % 100n).padStart(2, '0')

  return `${whole}.${fraction}`
}

const validateCheckoutItems = (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new OrderValidationError('Items must be a non-empty array.')
  }

  const productIds = new Set()

  const validatedItems = items.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new OrderValidationError('Each item must be an object.')
    }

    if (!isPositiveInteger(item.product_id)) {
      throw new OrderValidationError(
        'Product ID must be a positive integer.',
      )
    }

    const productId = Number(item.product_id)

    if (productIds.has(productId)) {
      throw new OrderValidationError('Duplicate products are not allowed.')
    }

    productIds.add(productId)

    return { productId }
  })

  return {
    productIds: [...productIds].sort((first, second) => first - second),
    validatedItems,
  }
}

export const createCustomerOrder = async (customerId, input) => {
  if (!isPositiveInteger(customerId)) {
    throw new OrderValidationError('Invalid authenticated customer.')
  }

  const { productIds, validatedItems } = validateCheckoutItems(input?.items)

  const client = await database.connect()
  let transactionStarted = false

  try {
    await client.query('BEGIN')
    transactionStarted = true

    const { rows: products } = await findProductsForOrder(client, productIds)
    const productsById = new Map(products.map((product) => [product.id, product]))

    if (productsById.size !== productIds.length) {
      throw new ProductNotFoundError(
        'One or more products do not exist or are inactive.',
      )
    }

    const { rows: bundleConflicts } = await findBundleConflicts(
      client,
      productIds,
    )

    if (bundleConflicts.length > 0) {
      throw new OrderValidationError(
        'A bundle cannot be purchased together with its individual components.',
      )
    }

    const calculatedItems = validatedItems.map(({ productId }) => {
      const product = productsById.get(productId)
      const priceInCents = parseMoneyToCents(product.price)
      const subtotalInCents = priceInCents

      return {
        productId,
        productTitle: product.title,
        unitPrice: centsToMoney(priceInCents),
        subtotal: centsToMoney(subtotalInCents),
        deliveryUrl: product.file_path,
        subtotalInCents,
      }
    })

    const totalInCents = calculatedItems.reduce(
      (total, item) => total + item.subtotalInCents,
      0n,
    )

    const { rows: orderRows } = await createOrder(
      client,
      Number(customerId),
      centsToMoney(totalInCents),
    )

    const order = orderRows[0]
    const orderItems = []

    for (const item of calculatedItems) {
      const { rows: itemRows } = await createOrderItem(client, {
        orderId: order.id,
        productId: item.productId,
        productTitle: item.productTitle,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
        deliveryUrl: item.deliveryUrl,
      })

      orderItems.push(itemRows[0])
    }

    await client.query('COMMIT')

    return { ...order, items: orderItems }
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK').catch(() => {})
    }

    throw error
  } finally {
    client.release()
  }
}

export const listCustomerOrders = async (customerId) => {
  const { rows } = await findOrdersByCustomerId(customerId)

  return rows
}

export const getCustomerOrder = async (customerId, orderId) => {
  const { rows: orderRows } = await findOrderByIdAndCustomerId(
    orderId,
    customerId,
  )

  if (orderRows.length === 0) {
    return null
  }

  const { rows: itemRows } = await findOrderItemsByOrderId(orderId)

  return { ...orderRows[0], items: itemRows }
}
