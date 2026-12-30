import { database } from '../infra/database.js'

import {
  findOrderForPayment,
  findPaymentByOrderId,
  findPaymentByIdAndCustomerId,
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

const isValidOrderId = (value) => {
  return (
    (typeof value === 'number' || typeof value === 'string') &&
    /^[1-9]\d*$/.test(String(value)) &&
    Number.isSafeInteger(Number(value))
  )
}

const isValidPaymentAmount = (value) => {
  const amount = String(value)

  return (
    /^(?:0|[1-9]\d*)\.\d{2}$/.test(amount) &&
    amount !== '0.00'
  )
}

const rollbackSafely = async (client) => {
  await client.query('ROLLBACK').catch((error) => {
    console.error('Erro ao desfazer transação:', error)
  })
}

const registerFailedAttempt = async (paymentId, error) => {
  const client = await database.connect()

  try {
    await client.query('BEGIN')

    const attemptNumberResult = await getNextAttemptNumber(
      client,
      paymentId
    )

    const attemptResult = await createPaymentAttempt(client, {
      paymentId,
      provider: 'juntos_se_faz',
      attemptNumber: Number(
        attemptNumberResult.rows[0].next_attempt_number
      ),
      providerPaymentId: null,
    })

    await updatePaymentAttempt(client, attemptResult.rows[0].id, {
      status: 'failed',
      providerRequestId: null,
      errorCode: error.statusCode
        ? String(error.statusCode)
        : 'GATEWAY_ERROR',
      errorMessage: error.message,
    })

    await updatePayment(client, paymentId, {
      status: 'rejected',
      checkoutUrl: null,
      expiresAt: null,
      paidAt: null,
      pixCode: null,
    })

    await client.query('COMMIT')
  } catch (databaseError) {
    await rollbackSafely(client)
    throw databaseError
  } finally {
    client.release()
  }
}

const persistGatewayPayment = async (paymentId, gatewayPayment) => {
  const client = await database.connect()

  try {
    await client.query('BEGIN')

    const attemptNumberResult = await getNextAttemptNumber(
      client,
      paymentId
    )

    const attemptResult = await createPaymentAttempt(client, {
      paymentId,
      provider: 'juntos_se_faz',
      attemptNumber: Number(
        attemptNumberResult.rows[0].next_attempt_number
      ),
      providerPaymentId: gatewayPayment.id,
    })

    await updatePaymentAttempt(client, attemptResult.rows[0].id, {
      status: 'pending',
      providerRequestId: null,
      errorCode: null,
      errorMessage: null,
    })

    const updatedPaymentResult = await updatePayment(
      client,
      paymentId,
      {
        status: 'pending',
        checkoutUrl: null,
        expiresAt: null,
        paidAt: null,
        pixCode: gatewayPayment.pix_code,
      }
    )

    await client.query('COMMIT')

    return updatedPaymentResult.rows[0]
  } catch (error) {
    await rollbackSafely(client)
    throw error
  } finally {
    client.release()
  }
}

export const createPixPaymentForOrder = async (orderId, customerId) => {
  if (!isValidOrderId(orderId)) {
    throw new PaymentValidationError('ID do pedido inválido.')
  }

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

    const amount = String(order.total_amount)

    if (!isValidPaymentAmount(amount)) {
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
    await rollbackSafely(client)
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
    try {
      await registerFailedAttempt(payment.id, error)
    } catch (databaseError) {
      console.error(
        'Falha ao registrar erro de comunicação com o gateway:',
        databaseError
      )
    }

    if (error instanceof GatewayError) {
      throw new PaymentGatewayError(error.message)
    }

    throw new PaymentGatewayError(
      'Não foi possível iniciar o pagamento.'
    )
  }

  try {
    return await persistGatewayPayment(payment.id, gatewayPayment)
  } catch (error) {
    console.error(
      `O gateway criou o pagamento ${gatewayPayment.id}, mas houve falha ao persistir a resposta no banco. Pagamento local: ${payment.id}.`,
      error
    )

    throw new PaymentGatewayError(
      'O pagamento foi iniciado, mas não foi possível salvar sua resposta. Entre em contato com o suporte antes de tentar novamente.'
    )
  }
}

export const getPaymentById = async (paymentId, customerId) => {
  if (!isValidOrderId(paymentId)) {
    throw new PaymentValidationError('ID do pagamento inválido.')
  }

  const paymentResult = await findPaymentByIdAndCustomerId(
    Number(paymentId),
    customerId
  )

  if (paymentResult.rows.length === 0) {
    throw new OrderNotFoundError('Pagamento não encontrado.')
  }

  return paymentResult.rows[0]
}
