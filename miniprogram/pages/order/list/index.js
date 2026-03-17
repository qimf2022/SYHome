const { listOrders } = require('../../../utils/trade-api')

Page({
  data: {
    orders: [],
    pageState: 'loading'
  },
  onShow() {
    this.loadOrders()
  },
  async loadOrders() {
    this.setData({ pageState: 'loading' })
    try {
      const data = await listOrders({ page: 1, pageSize: 50 })
      const list = data.list || []
      this.setData({
        orders: list,
        pageState: list.length ? 'ready' : 'empty'
      })
    } catch (e) {
      this.setData({ pageState: 'error' })
      wx.showToast({ title: e.message || '订单加载失败', icon: 'none' })
    }
  },
  onTapOrder(event) {
    const { id } = event.currentTarget.dataset
    wx.navigateTo({ url: `/pages/order/detail/index?id=${id}` })
  },
  onRetry() {
    this.loadOrders()
  }
})
