import { database } from '../infra/database.js'

const catalogQuery = `
  SELECT
    p.id,
    p.title,
    p.slug,
    p.product_type,
    p.short_description,
    p.description,
    p.image_url,
    p.price,
    p.is_active,
    p.created_at,
    p.updated_at,
    COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', category.id,
            'name', category.name,
            'slug', category.slug,
            'description', category.description
          )
          ORDER BY category.name ASC
        )
        FROM product_categories AS product_category
        INNER JOIN categories AS category
          ON category.id = product_category.category_id
        WHERE product_category.product_id = p.id
      ),
      '[]'::jsonb
    ) AS categories
  FROM products AS p
`

const isProvided = value => value !== undefined && value !== null && value !== ''

const buildCatalogQuery = (filters = {}, additionalConditions = []) => {
  const conditions = ['catalog_product.is_active = TRUE']
  const parameters = []

  if (Array.isArray(filters.categories) && filters.categories.length > 0) {
    parameters.push([...new Set(filters.categories)])
    conditions.push(`
      EXISTS (
        SELECT 1
        FROM product_categories AS filter_product_category
        INNER JOIN categories AS filter_category
          ON filter_category.id = filter_product_category.category_id
        WHERE filter_product_category.product_id = catalog_product.id
          AND filter_category.slug = ANY($${parameters.length}::text[])
      )
    `)
  }

  if (isProvided(filters.productType)) {
    parameters.push(filters.productType)
    conditions.push(`catalog_product.product_type = $${parameters.length}`)
  }

  if (isProvided(filters.minPrice)) {
    parameters.push(filters.minPrice)
    conditions.push(`catalog_product.price >= $${parameters.length}`)
  }

  if (isProvided(filters.maxPrice)) {
    parameters.push(filters.maxPrice)
    conditions.push(`catalog_product.price <= $${parameters.length}`)
  }

  conditions.push(...additionalConditions)

  const query = `
    WITH catalog_products AS (
      ${catalogQuery}
    )
    SELECT *
    FROM catalog_products AS catalog_product
    WHERE ${conditions.join('\n      AND ')}
  `

  return { query, parameters }
}

export const findActiveProducts = async (filters = {}) => {
  const { query, parameters } = buildCatalogQuery(filters)

  return database.query(`${query}\n    ORDER BY title ASC`, parameters)
}

export const findActiveProductById = async id => {
  const { query, parameters } = buildCatalogQuery({}, ['catalog_product.id = $1'])

  return database.query(query, [id, ...parameters])
}
