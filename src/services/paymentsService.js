import {
  findOrderForPayment,
  findPaymentByOrderId,
  createPayment,
  getNextAttemptNumber,
  createPaymentAttempt,
  updatePayment,
  updatePaymentAttempt,
} from '../repositories/paymentsRepository.js'

import {
  createPixPayment,
  GatewayError,
} from '../infra/juntosSeFazGateway.js'

export class PaymentValidationError extends Error {
  constructor(message) {
    super(message)
    this.name = 'PaymentValidationError'
  }
}

export class OrderNotFoundError extends Error {
  constructor(message) {
    super(message)
    this.name = 'OrderNotFoundError'
  }
}

export class PaymentConflictError extends Error {
  constructor(message) {
    super(message)
    this.name = 'PaymentConflictError'
  }
}

export class PaymentGatewayError extends Error {
  constructor(message) {
    super(message)
    this.name = 'PaymentGatewayError'
  }
}

export const createPixPaymentForOrder = async (orderId, customerId) => {
  if (!Number.isInteger(Number(orderId)) || Number(orderId) <= 0) {
    throw new PaymentValidationError('ID do pedido inválido.')
  }

  const { database } = await import('../infra/database.js')
  const client = await database.connect()

  let payment

  try {
    await client.query('BEGIN')

    const orderResult = await findOrderForPayment(
      client,
      Number(orderId),
      customerId
    )

    if (orderResult.rows.length === 0) {
      throw new OrderNotFoundError('Pedido não encontrado.')
    }

    const order = orderResult.rows[0]

    if (order.status !== 'pending') {
      throw new PaymentConflictError(
        'Este pedido não está disponível para pagamento.'
      )
    }

    const existingPaymentResult = await findPaymentByOrderId(
      client,
      order.id
    )

    if (existingPaymentResult.rows.length > 0) {
      const existingPayment = existingPaymentResult.rows[0]

      if (
        existingPayment.status === 'pending' &&
        existingPayment.pix_code
      ) {
        await client.query('COMMIT')
        return existingPayment
      }

      if (
        existingPayment.status === 'pending' ||
        existingPayment.status === 'processing'
      ) {
        throw new PaymentConflictError(
          'Já existe um pagamento em processamento para este pedido.'
        )
      }
    }

    const amount = Number(order.total_amount)

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new PaymentValidationError(
        'O valor do pedido é inválido.'
      )
    }

    const paymentResult = await createPayment(client, {
      orderId: order.id,
      provider: 'juntos_se_faz',
      paymentMethod: 'pix',
      amount,
      currency: 'BRL',
    })

    payment = paymentResult.rows[0]

    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  let gatewayPayment

  try {
    gatewayPayment = await createPixPayment({
      amount: Number(payment.amount),
      reference: `order-${orderId}-payment-${payment.id}`,
    })
  } catch (error) {
    const failureClient = await database.connect()

    try {
      await failureClient.query('BEGIN')

      const attemptNumberResult = await getNextAttemptNumber(
        failureClient,
        payment.id
      )

      const attemptResult = await createPaymentAttempt(failureClient, {
        paymentId: payment.id,
        provider: 'juntos_se_faz',
        attemptNumber: Number(
          attemptNumberResult.rows[0].next_attempt_number
        ),
        providerPaymentId: null,
      })

      await updatePaymentAttempt(
        failureClient,
        attemptResult.rows[0].id,
        {
          status: 'failed',
          providerRequestId: null,
          errorCode: error.statusCode
            ? String(error.statusCode)
            : 'GATEWAY_ERROR',
          errorMessage: error.message,
        }
      )

      await updatePayment(failureClient, payment.id, {
        status: 'rejected',
        checkoutUrl: null,
        expiresAt: null,
        paidAt: null,
        pixCode: null,
      })

      await failureClient.query('COMMIT')
    } catch (databaseError) {
      await failureClient.query('ROLLBACK')
      throw databaseError
    } finally {
      failureClient.release()
    }

    if (error instanceof GatewayError) {
      throw new PaymentGatewayError(error.message)
    }

    throw new PaymentGatewayError(
      'Não foi possível iniciar o pagamento.'
    )
  }

  const updateClient = await database.connect()

  try {
    await updateClient.query('BEGIN')

    const attemptNumberResult = await getNextAttemptNumber(
      updateClient,
      payment.id
    )

    const attemptResult = await createPaymentAttempt(updateClient, {
      paymentId: payment.id,
      provider: 'juntos_se_faz',
      attemptNumber: Number(
        attemptNumberResult.rows[0].next_attempt_number
      ),
      providerPaymentId: gatewayPayment.id,
    })

    await updatePaymentAttempt(
      updateClient,
      attemptResult.rows[0].id,
      {
        status: 'pending',
        providerRequestId: null,
        errorCode: null,
        errorMessage: null,
      }
    )

    const updatedPaymentResult = await updatePayment(
      updateClient,
      payment.id,
      {
        status: 'pending',
        checkoutUrl: null,
        expiresAt: null,
        paidAt: null,
        pixCode: gatewayPayment.pix_code,
      }
    )

    await updateClient.query('COMMIT')

    return updatedPaymentResult.rows[0]
  } catch (error) {
    await updateClient.query('ROLLBACK')
    throw error
  } finally {
    updateClient.release()
  }
}
