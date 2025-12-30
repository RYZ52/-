// 首页
const inventoryService = require('../../services/inventory')
const auth = require('../../utils/auth')
const store = require('../../store/index')
const formatter = require('../../utils/formatter')

Page({
  data: {
    userInfo: null,
    stockSummary: {
      total_quantity: 0,
      total_amount: 0,
      low_stock_count: 0
    },
    lowStockList: [],
    todayRecords: [],
    date: ''
  },

  onLoad() {
    this.checkLogin()
    this.setData({
      date: new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })
    })
  },

  onShow() {
    this.loadData()
  },

  // 检查登录状态
  checkLogin() {
    if (!auth.isLoggedIn()) {
      wx.redirectTo({
        url: '/pages/login/login'
      })
      return
    }
    this.setData({
      userInfo: store.userInfo || auth.getUserInfo()
    })
  },

  // 加载数据
  async loadData() {
    await Promise.all([
      this.loadStockSummary(),
      this.loadLowStock(),
      this.loadTodayRecords()
    ])
  },

  // 加载库存汇总
  async loadStockSummary() {
    try {
      const res = await inventoryService.getStockSummary()
      this.setData({
        stockSummary: res
      })
      store.setStockSummary(res)
    } catch (error) {
      console.error('加载库存汇总失败:', error)
    }
  },

  // 加载库存预警
  async loadLowStock() {
    try {
      const res = await inventoryService.getLowStock()
      this.setData({
        lowStockList: res.slice(0, 3) // 只显示前3条
      })
    } catch (error) {
      console.error('加载库存预警失败:', error)
    }
  },

  // 加载今日动态
  async loadTodayRecords() {
    try {
      const today = new Date().toISOString().split('T')[0]
      const entryRes = await inventoryService.getEntryList({
        date: today,
        page_size: 3
      })
      this.setData({
        todayRecords: entryRes.results || []
      })
    } catch (error) {
      console.error('加载今日动态失败:', error)
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadData().finally(() => {
      wx.stopPullDownRefresh()
    })
  },

  // 跳转到入库
  goToStockIn() {
    wx.navigateTo({
      url: '/pages/stock-in/stock-in'
    })
  },

  // 跳转到出库
  goToStockOut() {
    wx.navigateTo({
      url: '/pages/stock-out/stock-out'
    })
  },

  // 跳转到盘点
  goToInventoryCheck() {
    wx.navigateTo({
      url: '/pages/inventory-check/inventory-check'
    })
  },

  // 跳转到查询
  goToStockQuery() {
    wx.navigateTo({
      url: '/pages/stock-query/stock-query'
    })
  },

  // 格式化金额
  formatMoney(amount) {
    return formatter.formatMoney(amount)
  }
})

