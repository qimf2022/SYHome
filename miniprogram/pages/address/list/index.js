const { listAddresses, deleteAddress, setDefaultAddress } = require('../../../utils/trade-api')

Page({
  data: {
    mode: '',
    selectedId: '',
    addresses: []
  },
  onLoad(options) {
    this.setData({
      mode: options.mode || '',
      selectedId: options.selectedId || ''
    })
  },
  onShow() {
    this.loadAddresses()
  },
  async loadAddresses() {
    try {
      const addresses = await listAddresses()
      this.setData({ addresses })
    } catch (e) {
      wx.showToast({ title: e.message || '地址加载失败', icon: 'none' })
    }
  },
  onSelect(event) {
    if (this.data.mode !== 'select') {
      return
    }
    const { id } = event.currentTarget.dataset
    wx.setStorageSync('YH_PENDING_ADDRESS_ID', id)
    wx.navigateBack()
  },
  onAddAddress() {
    wx.navigateTo({ url: '/pages/address/edit/index' })
  },
  onEditAddress(event) {
    const { id } = event.currentTarget.dataset
    wx.navigateTo({ url: `/pages/address/edit/index?id=${id}` })
  },
  async onDeleteAddress(event) {
    const { id } = event.currentTarget.dataset
    wx.showModal({
      title: '删除地址',
      content: '确认删除该地址吗？',
      success: async (res) => {
        if (!res.confirm) return
        try {
          await deleteAddress(id)
          await this.loadAddresses()
          wx.showToast({ title: '已删除', icon: 'success' })
        } catch (e) {
          wx.showToast({ title: e.message || '删除失败', icon: 'none' })
        }
      }
    })
  },
  async onSetDefault(event) {
    event.stopPropagation && event.stopPropagation()
    const { id } = event.currentTarget.dataset
    try {
      await setDefaultAddress(id)
      await this.loadAddresses()
      wx.showToast({ title: '已设为默认地址', icon: 'success' })
    } catch (e) {
      wx.showToast({ title: e.message || '设置失败', icon: 'none' })
    }
  }
})
