const { getHomeConfig, getHomeRecommend, normalizeProduct } = require('../../utils/catalog-api')

Page({
  data: {
    pageState: 'loading',
    categories: [],
    categoryMeta: [],
    products: [],
    bannerText: '限时特惠 · 超舒服的系列'
  },
  onLoad() {
    this.loadPage()
  },
  onPullDownRefresh() {
    this.loadPage()
  },
  async loadPage() {
    this.setData({ pageState: 'loading' })
    try {
      const [config, recommend] = await Promise.all([getHomeConfig(), getHomeRecommend(1, 8)])
      const categoryMeta = (config.categories || []).map((item) => ({
        id: String(item.id),
        name: item.name || ''
      }))
      const categories = categoryMeta.map((item) => item.name)

      const recommendList = ((recommend && recommend.list) || (config && config.recommend_products) || [])
        .slice(0, 4)
        .map(normalizeProduct)

      const banner = (config.banners || [])[0] || {}
      const bannerText = banner.title ? `${banner.title} · 超舒服的系列` : '限时特惠 · 超舒服的系列'

      this.setData({
        categories,
        categoryMeta,
        products: recommendList,
        bannerText,
        pageState: recommendList.length ? 'ready' : 'empty'
      })
    } catch (e) {
      this.setData({ pageState: 'error' })
      wx.showToast({ title: e.message || '首页加载失败', icon: 'none' })
    } finally {
      wx.stopPullDownRefresh()
    }
  },
  onRetry() {
    this.loadPage()
  },
  onTapSearch() {
    wx.navigateTo({ url: '/pages/home/search/index' })
  },
  onTapBanner() {
    wx.navigateTo({ url: '/pages/home/topic/index' })
  },
  onTapCategory(event) {
    const { index } = event.currentTarget.dataset
    const hit = this.data.categoryMeta[Number(index)]
    wx.setStorageSync('selectedCategoryIndex', Number(index))
    if (hit && hit.id) {
      wx.setStorageSync('selectedCategoryId', String(hit.id))
    }
    wx.switchTab({
      url: '/pages/category/index'
    })
  },
  onTapProduct(event) {
    const { id } = event.detail
    wx.navigateTo({ url: `/pages/product/detail?id=${id}` })
  },
  onAddCart() {
    wx.showToast({ title: '已加入购物车', icon: 'success' })
  }
})
