const { getCategories, getProducts, normalizeProduct } = require('../../utils/catalog-api')

const PRICE_FILTERS = ['全部', '200以下', '200-399', '400-699', '700以上']

function getPriceBucket(price) {
  if (price < 200) return '200以下'
  if (price < 400) return '200-399'
  if (price < 700) return '400-699'
  return '700以上'
}

function getSortParam(sortType) {
  if (sortType === 'priceAsc') return 'price_asc'
  if (sortType === 'priceDesc') return 'price_desc'
  if (sortType === 'soldDesc') return 'sales'
  return 'comprehensive'
}

Page({
  data: {
    pageState: 'loading',
    categories: [],
    categoryMeta: [],
    activeIndex: 0,
    allProducts: [],
    categoryProducts: [],
    products: [],
    sortType: 'default',
    filterPanelVisible: false,
    filterOptions: {
      size: ['全部'],
      material: ['全部'],
      price: PRICE_FILTERS
    },
    filterSelections: {
      size: '全部',
      material: '全部',
      price: '全部'
    }
  },
  onLoad() {
    this.loadPage()
  },
  onShow() {
    const selectedCategoryId = wx.getStorageSync('selectedCategoryId')
    if (selectedCategoryId !== '' && selectedCategoryId !== undefined && selectedCategoryId !== null) {
      const targetIndex = this.data.categoryMeta.findIndex((item) => String(item.id) === String(selectedCategoryId))
      if (targetIndex > -1) {
        this.applyCategory(targetIndex)
      }
      wx.removeStorageSync('selectedCategoryId')
      wx.removeStorageSync('selectedCategoryIndex')
      return
    }

    const selectedCategoryIndex = wx.getStorageSync('selectedCategoryIndex')
    if (selectedCategoryIndex !== '' && selectedCategoryIndex !== undefined && selectedCategoryIndex !== null) {
      this.applyCategory(Number(selectedCategoryIndex) || 0)
      wx.removeStorageSync('selectedCategoryIndex')
    }
  },
  onPullDownRefresh() {
    this.loadPage()
  },
  async loadPage() {
    this.setData({ pageState: 'loading' })
    try {
      const categoryData = await getCategories()
      const categoryMeta = (categoryData.list || []).map((item) => ({
        id: String(item.id),
        name: item.name || ''
      }))
      if (!categoryMeta.length) {
        this.setData({ categories: [], categoryMeta: [], products: [], pageState: 'empty' })
        return
      }

      this.setData({
        categories: categoryMeta.map((item) => item.name),
        categoryMeta
      })

      await this.applyCategory(this.data.activeIndex)
    } catch (e) {
      this.setData({ pageState: 'error' })
      wx.showToast({ title: e.message || '分类加载失败', icon: 'none' })
    } finally {
      wx.stopPullDownRefresh()
    }
  },
  async applyCategory(index) {
    const activeIndex = Number(index) || 0
    const currentCategory = this.data.categoryMeta[activeIndex]
    if (!currentCategory) {
      this.setData({ pageState: 'empty', products: [] })
      return
    }

    this.setData({ pageState: 'loading' })
    try {
      const productData = await getProducts({
        categoryId: currentCategory.id,
        sort: getSortParam(this.data.sortType),
        page: 1,
        pageSize: 100
      })

      const list = (productData.list || []).map(normalizeProduct)
      const filters = productData.filters || []
      const sizeFilter = filters.find((item) => item.attr_code === 'size')
      const materialFilter = filters.find((item) => item.attr_code === 'material')

      this.setData({
        activeIndex,
        categoryProducts: list,
        allProducts: list,
        filterOptions: {
          size: ['全部', ...((sizeFilter && sizeFilter.values) || [])],
          material: ['全部', ...((materialFilter && materialFilter.values) || [])],
          price: PRICE_FILTERS
        },
        filterSelections: {
          size: '全部',
          material: '全部',
          price: '全部'
        },
        filterPanelVisible: false
      })
      this.applyFilterAndSort()
    } catch (e) {
      this.setData({ pageState: 'error' })
      wx.showToast({ title: e.message || '商品加载失败', icon: 'none' })
    }
  },
  applyFilterAndSort() {
    const { categoryProducts, filterSelections } = this.data
    let list = categoryProducts.filter((item) => {
      const sizeHit = filterSelections.size === '全部' || item.size === filterSelections.size
      const materialHit = filterSelections.material === '全部' || item.material === filterSelections.material
      const priceHit = filterSelections.price === '全部' || getPriceBucket(item.price || 0) === filterSelections.price
      return sizeHit && materialHit && priceHit
    })

    if (this.data.sortType === 'priceAsc') {
      list = list.sort((a, b) => (a.price || 0) - (b.price || 0))
    } else if (this.data.sortType === 'priceDesc') {
      list = list.sort((a, b) => (b.price || 0) - (a.price || 0))
    } else if (this.data.sortType === 'soldDesc') {
      list = list.sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))
    }

    this.setData({
      products: list,
      pageState: list.length ? 'ready' : 'empty'
    })
  },
  onChangeCategory(event) {
    const { index } = event.currentTarget.dataset
    this.applyCategory(index)
  },
  onSelectSort(event) {
    const { type } = event.currentTarget.dataset
    this.setData({ sortType: type })
    this.applyCategory(this.data.activeIndex)
  },
  onToggleFilter() {
    this.setData({ filterPanelVisible: !this.data.filterPanelVisible })
  },
  onSelectFilter(event) {
    const { key, value } = event.currentTarget.dataset
    this.setData({
      filterSelections: {
        ...this.data.filterSelections,
        [key]: value
      }
    })
  },
  onResetFilter() {
    this.setData({
      filterSelections: {
        size: '全部',
        material: '全部',
        price: '全部'
      }
    })
  },
  onConfirmFilter() {
    this.setData({ filterPanelVisible: false })
    this.applyFilterAndSort()
  },
  onTapSearch() {
    wx.navigateTo({ url: '/pages/home/search/index' })
  },
  onRetry() {
    this.loadPage()
  },
  onTapProduct(event) {
    const { id } = event.detail
    wx.navigateTo({ url: `/pages/product/detail?id=${id}` })
  },
  onAddCart() {
    wx.showToast({ title: '已加入购物车', icon: 'success' })
  }
})
