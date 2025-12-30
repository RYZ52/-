const stockcheckService = require('../../services/stockcheck')

Page({
  data: {
    list: [],
    loading: false
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.loadData()
  },

  async loadData() {
    this.setData({ loading: true })
    try {
      const res = await stockcheckService.getCheckList()
      const list = res.results || res || []
      // 格式化状态显示
      const formattedList = list.map(item => ({
        ...item,
        status_text: this.getStatusText(item.status)
      }))
      this.setData({ list: formattedList })
    } catch (error) {
      console.error('加载盘点列表失败:', error)
      wx.showToast({ 
        title: error.message || '加载失败', 
        icon: 'none' 
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  getStatusText(status) {
    const statusMap = {
      'draft': '草稿',
      'pending': '待审核',
      'approved': '已通过',
      'rejected': '已拒绝'
    }
    return statusMap[status] || status
  },

  // 创建盘点单
  createCheck() {
    // 跳转到盘点页面
    wx.navigateTo({
      url: '/pages/inventory-check/create'
    })
  },

  // 查看详情
  viewDetail(e) {
    const id = e.currentTarget.dataset.id
    if (!id) {
      wx.showToast({
        title: '数据错误',
        icon: 'none'
      })
      return
    }
    
    // 跳转到详情页面
    wx.navigateTo({
      url: `/pages/inventory-check/detail?id=${id}`
    })
  }
})

