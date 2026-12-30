import {
  findActiveProductById,
  findActiveProducts,
} from '../repositories/productsRepository.js'

const productTypes = new Set(['guide', 'template', 'checklist', 'bundle'])

const isPositiveInteger = value => /^[1-9]\d*$/.test(value)

const isValidSlug = slug =>
  typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)

const parsePriceParameter = (value, parameterName) => {
  if (value === undefined) return { value: undefined }
  if (typeof value !== 'string' || value.trim() === '') {
    return { error: `${parameterName} must be a finite non-negative number` }
  }

  const numericValue = Number(value)
  if (!Number.isFinite(numericValue) || numericValue < 0) {
    return { error: `${parameterName} must be a finite non-negative number` }
  }

  return { value: numericValue }
}

const parseProductFilters = query => {
  const filters = {}

  if (query.categories !== undefined) {
    if (typeof query.categories !== 'string' || query.categories.trim() === '') {
      return { error: 'categories must contain one or more slugs' }
    }

    const categories = query.categories.split(',').map(category => category.trim())
    if (categories.some(category => !category || !isValidSlug(category))) {
      return { error: 'categories must contain valid slugs' }
    }

    if (new Set(categories).size !== categories.length) {
      return { error: 'categories must not contain duplicate slugs' }
    }

    filters.categories = categories
  }

  if (query.productType !== undefined) {
    if (typeof query.productType !== 'string' || !productTypes.has(query.productType)) {
      return { error: 'productType must be guide, template, checklist or bundle' }
    }

    filters.productType = query.productType
  }

  for (const parameterName of ['minPrice', 'maxPrice']) {
    const result = parsePriceParameter(query[parameterName], parameterName)
    if (result.error) return result
    if (result.value !== undefined) filters[parameterName] = result.value
  }

  if (filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice) {
    return { error: 'minPrice must not be greater than maxPrice' }
  }

  return { filters }
}

export const listProducts = async (request, response) => {
  const { filters, error: validationError } = parseProductFilters(request.query)

  if (validationError) {
    return response.status(400).json({ error: validationError })
  }

  try {
    const { rows } = await findActiveProducts(filters)
    return response.status(200).json(rows)
  } catch (error) {
    console.error('Failed to list products:', error)
    return response.status(500).json({ error: 'Internal server error' })
  }
}

export const getProductById = async (request, response) => {
  const { id } = request.params

  if (!isPositiveInteger(id)) {
    return response.status(400).json({ error: 'Invalid product ID' })
  }

  const numericId = Number(id)
  if (!Number.isSafeInteger(numericId) || numericId > 2147483647) {
    return response.status(400).json({ error: 'Invalid product ID' })
  }

  try {
    const { rows } = await findActiveProductById(numericId)

    if (rows.length === 0) {
      return response.status(404).json({ error: 'Product not found' })
    }

    return response.status(200).json(rows[0])
  } catch (error) {
    console.error('Failed to find product:', error)
    return response.status(500).json({ error: 'Internal server error' })
  }
}
