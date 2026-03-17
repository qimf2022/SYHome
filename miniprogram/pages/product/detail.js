const {
  getProductDetail,
  getProductSpecs,
  getProductRecommend,
  normalizeProduct,
  normalizeSku,
  uniqueValues
} = require('../../utils/catalog-api')
const { addCart, quickAddProduct } = require('../../utils/trade-api')

const BED_TYPE_SIZE_MAP = {
  单人床: '1.2m',
  标准双人床: '1.5m',
  大床: '1.8m',
  加大床: '2.0m'
}

Page({
  data: {
    pageState: 'loading',
    productId: '',
    product: null,
    specs: {
      size: [],
      material: []
    },
    selectedSpecs: {
      size: '',
      material: ''
    },
    currentSku: null,
    selectedBedType: '标准双人床',
    assistantSuggestion: '',
    recommendProducts: [],
    galleryImages: [],
    galleryImagesBase: []
  },

  onLoad(options) {
    this.setData({ productId: options.id || '' })
    this.loadPage()
  },
  onPullDownRefresh() {
    this.loadPage()
  },
  async loadPage() {
    this.setData({ pageState: 'loading' })
    try {
      const productId = this.data.productId
      const [detailData, specData, recommendData] = await Promise.all([
        getProductDetail(productId),
        getProductSpecs(productId),
        getProductRecommend(productId, 4)
      ])

      const product = normalizeProduct(detailData)
      const skus = (specData.skus || []).map(normalizeSku)

      if (!skus.length) {
        this.setData({ pageState: 'empty' })
        return
      }

      const sizeList = uniqueValues(skus.map((item) => item.size))
      const materialList = uniqueValues(skus.map((item) => item.material))
      const firstSku = skus[0]
      const selectedSpecs = {
        size: firstSku.size || '',
        material: firstSku.material || ''
      }

      const recommendProducts = (recommendData.list || []).map(normalizeProduct)
      const mediaImages = (detailData.media || [])
        .map((item) => item.media_url || item.cover_url || '')
        .filter(Boolean)
      const galleryImagesBase = uniqueValues([product.image].concat(mediaImages).filter(Boolean))
      const galleryImages = this.composeGalleryImages(firstSku.image, galleryImagesBase)

      this.setData({

        product: {
          ...product,
          soldCount: Number(detailData.sales_count || 0),
          skuList: skus,
          attrs: detailData.detail_attrs || []
        },
        specs: {
          size: sizeList,
          material: materialList
        },
        selectedSpecs,
        currentSku: firstSku,
        recommendProducts,
        galleryImages,
        galleryImagesBase,
        pageState: 'ready'
      })

      this.updateAssistantSuggestion('标准双人床')
    } catch (e) {
      this.setData({ pageState: 'error' })
      wx.showToast({ title: e.message || '商品详情加载失败', icon: 'none' })
    } finally {
      wx.stopPullDownRefresh()
    }
  },
  composeGalleryImages(skuImage, baseList) {
    return uniqueValues([skuImage].concat(baseList || []).filter(Boolean))
  },
  onSelectSpec(event) {

    const { key, value } = event.currentTarget.dataset
    const nextSelected = {
      ...this.data.selectedSpecs,
      [key]: value
    }
    this.setData({ selectedSpecs: nextSelected })
    this.syncCurrentSku(nextSelected)
  },
  syncCurrentSku(selectedSpecs) {
    const sku = (((this.data.product || {}).skuList) || []).find(
      (item) => item.size === selectedSpecs.size && item.material === selectedSpecs.material
    )
    if (!sku) {
      wx.showToast({ title: '该规格暂不可售', icon: 'none' })
      return
    }
    this.setData({
      currentSku: sku,
      galleryImages: this.composeGalleryImages(sku.image, this.data.galleryImagesBase)
    })

  },
  onSelectBedType(event) {
    const { type } = event.currentTarget.dataset
    this.updateAssistantSuggestion(type)
  },
  updateAssistantSuggestion(type) {
    const suggestSize = BED_TYPE_SIZE_MAP[type] || ''
    let matched = ''
    if (suggestSize) {
      const hit = (this.data.specs.size || []).find((item) => item.indexOf(suggestSize) > -1)
      matched = hit || ''
    }
    const suggestion = matched
      ? `推荐选择 ${matched} 尺寸，当前床型为 ${type}。`
      : `当前床型为 ${type}，建议优先选择 ${suggestSize || '标准'} 规格。`
    this.setData({
      selectedBedType: type,
      assistantSuggestion: suggestion
    })
  },
  onTapRecommend(event) {
    const { id } = event.detail
    wx.navigateTo({ url: `/pages/product/detail?id=${id}` })
  },
  async onAddRecommendCart(event) {
    try {
      const { id } = event.detail
      await quickAddProduct(id, 1)
      wx.showToast({ title: '推荐商品已加购', icon: 'success' })
    } catch (e) {
      wx.showToast({ title: e.message || '加购失败', icon: 'none' })
    }
  },
  onRetry() {
    this.loadPage()
  },
  async onAddCart() {
    if (!this.data.currentSku || !this.data.product) {
      wx.showToast({ title: '请先选择规格', icon: 'none' })
      return
    }
    try {
      await addCart({
        productId: this.data.product.id,
        skuId: this.data.currentSku.id,
        quantity: 1
      })
      wx.showToast({ title: '加入购物车成功', icon: 'success' })
    } catch (e) {
      wx.showToast({ title: e.message || '加购失败', icon: 'none' })
    }
  },
  async onBuyNow() {
    if (!this.data.currentSku || !this.data.product) {
      wx.showToast({ title: '请先选择规格', icon: 'none' })
      return
    }
    try {
      await addCart({
        productId: this.data.product.id,
        skuId: this.data.currentSku.id,
        quantity: 1
      })
      wx.switchTab({ url: '/pages/cart/index' })
    } catch (e) {
      wx.showToast({ title: e.message || '加购失败', icon: 'none' })
    }
  }
})
