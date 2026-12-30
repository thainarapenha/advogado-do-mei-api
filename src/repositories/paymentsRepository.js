import { database } from '../infra/database.js'

export const findOrderForPayment = async (client, orderId, customerId) => {
  const query = `
    SELECT id, customer_id, status, total_amount
    FROM orders
    WHERE id = $1 AND customer_id = $2
    FOR UPDATE
  `

  return client.query(query, [orderId, customerId])
}

export const findPaymentByOrderId = async (client, orderId) => {
  const query = `
    SELECT *
    FROM payments
    WHERE order_id = $1
    ORDER BY id DESC
    LIMIT 1
  `

  return client.query(query, [orderId])
}

export const createPayment = async (client, payment) => {
  const query = `
    INSERT INTO payments (
      order_id,
      provider,
      payment_method,
      status,
      amount,
      currency
    )
    VALUES ($1, $2, $3, 'pending', $4, $5)
    RETURNING *
  `

  const parameters = [
    payment.orderId,
    payment.provider,
    payment.paymentMethod,
    payment.amount,
    payment.currency,
  ]

  return client.query(query, parameters)
}

export const getNextAttemptNumber = async (client, paymentId) => {
  const query = `
    SELECT COALESCE(MAX(attempt_number), 0) + 1 AS next_attempt_number
    FROM payment_attempts
    WHERE payment_id = $1
  `

  return client.query(query, [paymentId])
}

export const createPaymentAttempt = async (client, attempt) => {
  const query = `
    INSERT INTO payment_attempts (
      payment_id,
      provider,
      attempt_number,
      status,
      provider_payment_id
    )
    VALUES ($1, $2, $3, 'pending', $4)
    RETURNING *
  `

  const parameters = [
    attempt.paymentId,
    attempt.provider,
    attempt.attemptNumber,
    attempt.providerPaymentId,
  ]

  return client.query(query, parameters)
}

export const updatePayment = async (client, paymentId, updates) => {
  const query = `
    UPDATE payments
    SET
      status = $2,
      checkout_url = $3,
      expires_at = $4,
      paid_at = $5,
      pix_code = $6
    WHERE id = $1
    RETURNING *
  `

  const parameters = [
    paymentId,
    updates.status,
    updates.checkoutUrl,
    updates.expiresAt,
    updates.paidAt,
    updates.pixCode,
  ]

  return client.query(query, parameters)
}

export const updatePaymentAttempt = async (client, attemptId, updates) => {
  const query = `
    UPDATE payment_attempts
    SET
      status = $2,
      provider_request_id = $3,
      error_code = $4,
      error_message = $5
    WHERE id = $1
    RETURNING *
  `

  const parameters = [
    attemptId,
    updates.status,
    updates.providerRequestId,
    updates.errorCode,
    updates.errorMessage,
  ]

  return client.query(query, parameters)
}

export const findPaymentByIdAndCustomerId = async (paymentId, customerId) => {
  const query = `
    SELECT
      p.id,
      p.order_id,
      p.provider,
      p.payment_method,
      p.status,
      p.amount,
      p.currency,
      p.checkout_url,
      p.pix_code,
      p.expires_at,
      p.paid_at,
      p.created_at,
      p.updated_at
    FROM payments p
    INNER JOIN orders o ON o.id = p.order_id
    WHERE p.id = $1
      AND o.customer_id = $2
  `

  return database.query(query, [paymentId, customerId])
}