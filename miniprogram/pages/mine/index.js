const { getProfile } = require('../../utils/user-api')

Page({
  data: {
    profile: {
      nickname: '诗语访客',
      memberLevel: '银卡会员',
      phone: '',
      avatarUrl: '',
      couponCount: 0,

      points: 0,
      favoriteCount: 0
    },
    avatarText: '语',
    assetCards: [
      { key: 'couponCount', label: '优惠券', url: '/pages/marketing/coupon/index' },
      { key: 'points', label: '积分', url: '/pages/marketing/points/index' },
      { key: 'favoriteCount', label: '收藏', url: '/pages/user/favorites/index' }
    ],
    menuList: [
      { label: '我的订单', url: '/pages/order/list/index' },
      { label: '收藏商品', url: '/pages/user/favorites/index' },
      { label: '浏览足迹', url: '/pages/user/history/index' },
      { label: '绑定手机号', url: '/pages/user/bind-mobile/index' },
      { label: '领券中心', url: '/pages/marketing/coupon/index' },
      { label: '储值卡/礼品卡', url: '/pages/marketing/gift-card/index' },
      { label: '活动专区', url: '/pages/marketing/activity/index' },
      { label: '关于我们/客服', url: '/pages/user/about/index' }
    ]
  },
  async onShow() {
    try {
      const profile = await getProfile()
      this.setData({
        profile,
        avatarText: (profile.nickname || '诗语访客').charAt(0)
      })
    } catch (e) {
      wx.showToast({ title: e.message || '用户信息加载失败', icon: 'none' })
    }
  },
  onTapOrder() {
    wx.navigateTo({ url: '/pages/order/list/index' })
  },
  onTapAsset(event) {
    const { url } = event.currentTarget.dataset
    if (url) {
      wx.navigateTo({ url })
    }
  },
  onTapMenu(event) {
    const { url } = event.currentTarget.dataset
    if (url) {
      wx.navigateTo({ url })
    }
  }
})
