const { request, resolveAssetUrl } = require('./request')


function toNumber(value, fallback = 0) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function normalizeProduct(item = {}) {
  return {
    id: String(item.id || ''),
    title: item.title || '',
    subtitle: item.subtitle || '',
    image: resolveAssetUrl(item.main_image || item.image || ''),

    price: toNumber(item.min_price !== undefined ? item.min_price : item.price),
    originPrice: toNumber(
      item.original_min_price !== undefined
        ? item.original_min_price
        : item.originPrice !== undefined
        ? item.originPrice
        : item.max_price !== undefined
        ? item.max_price
        : item.price
    ),
    soldCount: toNumber(item.sales_count !== undefined ? item.sales_count : item.soldCount),
    category: item.category && item.category.name ? item.category.name : item.category || ''
  }
}

function normalizeSku(sku = {}) {
  const specs = sku.specs_json || {}
  return {
    id: String(sku.id || ''),
    size: specs.size || specs.尺寸 || '',
    material: specs.material || specs.材质 || specs.color || specs.颜色 || '',
    price: toNumber(sku.price),
    originPrice: toNumber(sku.original_price !== undefined ? sku.original_price : sku.price),
    stock: toNumber(sku.stock, 0),
    image: resolveAssetUrl(sku.image_url || '')

  }
}

function uniqueValues(list) {
  return Array.from(new Set((list || []).filter(Boolean)))
}

async function getHomeConfig() {
  return request({ url: '/home/config', method: 'GET', withAuth: false })
}

async function getHomeRecommend(page = 1, pageSize = 20) {
  return request({
    url: '/home/recommend',
    method: 'GET',
    withAuth: false,
    data: { page, page_size: pageSize }
  })
}

async function getCategories() {
  return request({ url: '/categories', method: 'GET', withAuth: false })
}

async function getProducts(params = {}) {
  const payload = {
    category_id: params.categoryId,
    keyword: params.keyword,
    sort: params.sort,
    page: params.page || 1,
    page_size: params.pageSize || 20
  }
  return request({ url: '/products', method: 'GET', data: payload })
}

async function getProductDetail(productId) {
  return request({ url: `/products/${productId}`, method: 'GET' })
}

async function getProductSpecs(productId) {
  return request({ url: `/products/${productId}/specs`, method: 'GET' })
}

async function getProductRecommend(productId, limit = 4) {
  return request({
    url: `/products/${productId}/recommend`,
    method: 'GET',
    data: { limit }
  })
}

async function getSearchHot() {
  return request({ url: '/search/hot', method: 'GET', withAuth: false })
}

async function getSearchHistory(limit = 10) {
  return request({ url: '/search/history', method: 'GET', data: { limit } })
}

async function clearSearchHistory() {
  return request({ url: '/search/history', method: 'DELETE' })
}

module.exports = {
  getHomeConfig,
  getHomeRecommend,
  getCategories,
  getProducts,
  getProductDetail,
  getProductSpecs,
  getProductRecommend,
  getSearchHot,
  getSearchHistory,
  clearSearchHistory,
  normalizeProduct,
  normalizeSku,
  uniqueValues
}
