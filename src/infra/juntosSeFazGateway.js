const getGatewayConfig = () => {
  const { JUNTOS_SE_FAZ_TOKEN, JUNTOS_SE_FAZ_BASE_URL } = process.env

  if (!JUNTOS_SE_FAZ_TOKEN || !JUNTOS_SE_FAZ_BASE_URL) {
    throw new Error('Juntos Se Faz não está configurado.')
  }

  return {
    token: JUNTOS_SE_FAZ_TOKEN,
    baseUrl: JUNTOS_SE_FAZ_BASE_URL.replace(/\/+$/, ''),
  }
}

export class GatewayError extends Error {
  constructor(message, statusCode = null) {
    super(message)
    this.name = 'GatewayError'
    this.statusCode = statusCode
  }
}

export const createPixPayment = async ({
  amount,
  reference,
}) => {
  const { token, baseUrl } = getGatewayConfig()

  let response

  try {
    response = await fetch(`${baseUrl}/payments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount,
        currency: 'BRL',
        reference,
        method: 'pix',
      }),
      signal: AbortSignal.timeout(10000),
    })
  } catch (error) {
    throw new GatewayError(
      'Não foi possível conectar ao gateway de pagamento.',
    )
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new GatewayError(
      'O gateway recusou a solicitação de pagamento.',
      response.status,
    )
  }

  if (!data?.id || !data?.status || !data?.pix_code) {
    throw new GatewayError(
      'O gateway retornou uma resposta de pagamento inválida.',
    )
  }

  return data
}
2