import {
  createPixPaymentForOrder,
  PaymentValidationError,
  OrderNotFoundError,
  PaymentConflictError,
  PaymentGatewayError,
  getPaymentById
} from '../services/paymentsService.js'

export const createPixPayment = async (req, res) => {
  try {
    const { orderId } = req.params
    const customerId = req.authenticatedCustomerId

    const payment = await createPixPaymentForOrder(
      orderId,
      customerId
    )

    return res.status(201).json({
      message: 'Pagamento Pix iniciado com sucesso.',
      payment: {
        id: payment.id,
        order_id: payment.order_id,
        status: payment.status,
        payment_method: payment.payment_method,
        amount: payment.amount,
        currency: payment.currency,
        pix_code: payment.pix_code,
        expires_at: payment.expires_at,
        created_at: payment.created_at,
      },
    })
  } catch (error) {
    if (error instanceof PaymentValidationError) {
      return res.status(400).json({ message: error.message })
    }

    if (error instanceof OrderNotFoundError) {
      return res.status(404).json({ message: error.message })
    }

    if (error instanceof PaymentConflictError) {
      return res.status(409).json({ message: error.message })
    }

    if (error instanceof PaymentGatewayError) {
      return res.status(502).json({ message: error.message })
    }

    console.error('Erro ao iniciar pagamento Pix:', error)

    return res.status(500).json({
      message: 'Erro interno ao iniciar pagamento.',
    })
  }
}

export const getPayment = async (req, res) => {
  try {
    const { id } = req.params
    const customerId = req.authenticatedCustomerId

    const payment = await getPaymentById(id, customerId)

    return res.status(200).json({
      payment: {
        id: payment.id,
        order_id: payment.order_id,
        status: payment.status,
        payment_method: payment.payment_method,
        amount: payment.amount,
        currency: payment.currency,
        checkout_url: payment.checkout_url,
        pix_code: payment.pix_code,
        expires_at: payment.expires_at,
        paid_at: payment.paid_at,
        created_at: payment.created_at,
      },
    })
  } catch (error) {
    if (error instanceof PaymentValidationError) {
      return res.status(400).json({ message: error.message })
    }

    if (error instanceof OrderNotFoundError) {
      return res.status(404).json({ message: error.message })
    }

    console.error('Erro ao consultar pagamento:', error)

    return res.status(500).json({
      message: 'Erro interno ao consultar pagamento.',
    })
  }
}
