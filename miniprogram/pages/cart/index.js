const { getCart, updateCartItem, deleteCartItems } = require('../../utils/trade-api')

Page({
  data: {
    pageState: 'loading',
    cartItems: [],
    allChecked: false,
    selectedCount: 0,
    totalAmount: 0
  },
  onShow() {
    this.loadCart()
  },
  async loadCart() {
    this.setData({ pageState: 'loading' })
    try {
      const data = await getCart()
      const list = data.items || []
      if (!list.length) {
        this.setData({ pageState: 'empty', cartItems: [] })
        return
      }
      this.setData({
        cartItems: list,
        selectedCount: data.selectedCount,
        totalAmount: data.selectedAmount,
        pageState: 'ready'
      })
      this.calcSummary()
    } catch (e) {
      this.setData({ pageState: 'error' })
      wx.showToast({ title: e.message || '购物车加载失败', icon: 'none' })
    }
  },
  calcSummary() {
    const checkedItems = this.data.cartItems.filter((item) => item.checked && !item.invalid)
    const selectedCount = checkedItems.length
    const totalAmount = Number(checkedItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2))
    const validItems = this.data.cartItems.filter((item) => !item.invalid)
    const allChecked = !!validItems.length && validItems.every((item) => item.checked)
    this.setData({ selectedCount, totalAmount, allChecked })
  },
  async onToggleItem(event) {
    const { id } = event.currentTarget.dataset
    const target = this.data.cartItems.find((item) => item.id === id)
    if (!target || target.invalid) return
    try {
      await updateCartItem(id, { checked: !target.checked })
      await this.loadCart()
    } catch (e) {
      wx.showToast({ title: e.message || '操作失败', icon: 'none' })
    }
  },
  async onToggleAll() {
    const nextChecked = !this.data.allChecked
    const validItems = this.data.cartItems.filter((item) => !item.invalid)
    try {
      await Promise.all(validItems.map((item) => updateCartItem(item.id, { checked: nextChecked })))
      await this.loadCart()
    } catch (e) {
      wx.showToast({ title: e.message || '全选失败', icon: 'none' })
    }
  },
  async onChangeQty(event) {
    const { id, type } = event.currentTarget.dataset
    const target = this.data.cartItems.find((item) => item.id === id)
    if (!target) return
    const delta = type === 'inc' ? 1 : -1
    const quantity = Math.max(1, Math.min(target.quantity + delta, target.stock || 999))
    try {
      await updateCartItem(id, { quantity })
      await this.loadCart()
    } catch (e) {
      wx.showToast({ title: e.message || '数量更新失败', icon: 'none' })
    }
  },
  async onDeleteChecked() {
    const checkedIds = this.data.cartItems.filter((item) => item.checked && !item.invalid).map((item) => item.id)
    if (!checkedIds.length) {
      wx.showToast({ title: '请先选择商品', icon: 'none' })
      return
    }
    try {
      await deleteCartItems(checkedIds)
      wx.showToast({ title: '已删除选中商品', icon: 'success' })
      await this.loadCart()
    } catch (e) {
      wx.showToast({ title: e.message || '删除失败', icon: 'none' })
    }
  },
  onGoCheckout() {
    const checkedIds = this.data.cartItems
      .filter((item) => item.checked && !item.invalid)
      .map((item) => item.id)
    if (!checkedIds.length) {
      wx.showToast({ title: '请选择结算商品', icon: 'none' })
      return
    }
    wx.setStorageSync('YH_CHECKOUT_IDS', checkedIds)
    wx.navigateTo({ url: '/pages/order/confirm/index' })
  },
  onTapProduct(event) {
    const { productId } = event.currentTarget.dataset
    wx.navigateTo({ url: `/pages/product/detail?id=${productId}` })
  },
  onContinueShopping() {
    wx.switchTab({ url: '/pages/home/index' })
  },
  onRetry() {
    this.loadCart()
  }
})
