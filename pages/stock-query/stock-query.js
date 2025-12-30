const inventoryService = require('../../services/inventory')

Page({
  data: {
    keyword: '',
    list: [],
    loading: false,
    searchTimer: null,
    activeFilter: 'all', // all, low
    showFilterModal: false,
    warehouses: [],
    categories: [],
    filterWarehouseIndex: -1,
    filterCategoryIndex: -1,
    filterStockStatus: 0,
    stockStatusOptions: ['全部', '库存充足', '库存不足', '库存预警']
  },

  onLoad() {
    // 初始不加载数据，等待用户搜索
    this.setData({ 
      list: [],
      loading: false 
    })
    // 加载仓库和分类列表
    this.loadWarehouses()
    this.loadCategories()
  },

  onShow() {
    // 每次显示页面时，如果有关键词则刷新数据
    if (this.data.keyword && this.data.keyword.trim()) {
      this.loadData()
    }
  },

  async loadData() {
    const keyword = this.data.keyword && this.data.keyword.trim()
    
    // 如果没有关键词，不加载数据
    if (!keyword) {
      this.setData({ list: [] })
      return
    }
    
    this.setData({ loading: true })
    try {
      const params = {
        search: keyword  // 后端会根据这个参数进行搜索匹配
      }
      
      // 高级筛选条件
      if (this.data.filterWarehouseIndex >= 0) {
        const warehouse = this.data.warehouses[this.data.filterWarehouseIndex]
        if (warehouse) {
          params.warehouse = warehouse.id
        }
      }
      
      if (this.data.filterCategoryIndex >= 0) {
        const category = this.data.categories[this.data.filterCategoryIndex]
        if (category) {
          params.category = category.id
        }
      }
      
      // 调用API，后端会进行搜索匹配
      const res = await inventoryService.getBalanceList(params)
      let list = res.results || res || []
      
      // 前端二次验证：确保结果中包含关键词（防止后端搜索不准确）
      if (keyword && list.length > 0) {
        const lowerKeyword = keyword.toLowerCase()
        list = list.filter(item => {
          const materialName = (item.material_name || (item.material && item.material.name) || '').toLowerCase()
          const materialSpec = (item.material && item.material.specification || '').toLowerCase()
          return materialName.includes(lowerKeyword) || materialSpec.includes(lowerKeyword)
        })
      }
      
      // 根据筛选条件过滤
      if (this.data.activeFilter === 'low') {
        list = list.filter(item => {
          const safetyStock = (item.material && item.material.safety_stock) || 0
          return item.quantity <= safetyStock
        })
      }
      
      // 库存状态筛选
      if (this.data.filterStockStatus > 0) {
        const status = this.data.filterStockStatus
        list = list.filter(item => {
          const safetyStock = (item.material && item.material.safety_stock) || 0
          if (status === 1) return item.quantity > safetyStock // 库存充足
          if (status === 2) return item.quantity <= safetyStock && item.quantity > 0 // 库存不足
          if (status === 3) return item.quantity <= safetyStock // 库存预警
          return true
        })
      }
      
      this.setData({ list: list })
    } catch (error) {
      console.error('加载库存列表失败:', error)
      const errorMsg = error.data?.detail || error.data?.message || error.message || '加载失败'
      wx.showToast({ 
        title: errorMsg, 
        icon: 'none',
        duration: 2000
      })
      this.setData({ list: [] })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 输入搜索关键词（防抖）
  onSearchInput(e) {
    const keyword = e.detail.value
    this.setData({ keyword: keyword })
    
    // 清除之前的定时器
    if (this.data.searchTimer) {
      clearTimeout(this.data.searchTimer)
    }
    
    // 设置防抖，500ms后自动搜索
    const timer = setTimeout(() => {
      this.loadData()
    }, 500)
    
    this.setData({ searchTimer: timer })
  },

  // 点击搜索按钮
  onSearch() {
    if (this.data.searchTimer) {
      clearTimeout(this.data.searchTimer)
    }
    this.loadData()
  },

  // 设置筛选
  setFilter(e) {
    const filter = e.currentTarget.dataset.filter
    this.setData({ activeFilter: filter })
    this.loadData()
  },

  // 显示高级筛选
  showFilter() {
    this.setData({ showFilterModal: true })
  },

  // 隐藏高级筛选
  hideFilter() {
    this.setData({ showFilterModal: false })
  },

  // 阻止事件冒泡
  stopPropagation() {
    // 空函数，用于阻止事件冒泡
  },

  // 仓库选择
  onWarehouseChange(e) {
    this.setData({ filterWarehouseIndex: parseInt(e.detail.value) })
  },

  // 分类选择
  onCategoryChange(e) {
    this.setData({ filterCategoryIndex: parseInt(e.detail.value) })
  },

  // 库存状态选择
  onStockStatusChange(e) {
    this.setData({ filterStockStatus: parseInt(e.detail.value) })
  },

  // 重置筛选
  resetFilter() {
    this.setData({
      filterWarehouseIndex: -1,
      filterCategoryIndex: -1,
      filterStockStatus: 0
    })
  },

  // 应用筛选
  applyFilter() {
    this.hideFilter()
    this.loadData()
  },

  // 加载仓库列表
  async loadWarehouses() {
    try {
      const request = require('../../utils/request')
      const warehouses = await request.get('/accounts/warehouses/')
      const list = warehouses.results || warehouses || []
      this.setData({ warehouses: list })
    } catch (error) {
      console.error('加载仓库列表失败:', error)
    }
  },

  // 加载分类列表
  async loadCategories() {
    try {
      const inventoryService = require('../../services/inventory')
      const categories = await inventoryService.getMaterialList({})
      // 这里需要调用分类接口，暂时使用空数组
      this.setData({ categories: [] })
    } catch (error) {
      console.error('加载分类列表失败:', error)
    }
  },

  // 查看库存详情
  viewDetail(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    wx.navigateTo({
      url: `/pages/stock-query/detail/detail?id=${id}`
    })
  }
})

