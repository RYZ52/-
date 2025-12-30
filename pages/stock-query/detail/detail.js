const request = require('../../../utils/request')

Page({
  data: {
    id: null,
    detail: null,
    loading: true
  },

  onLoad(options) {
    if (options && options.id) {
      this.setData({ id: options.id })
      this.loadDetail()
    } else {
      wx.showToast({
        title: '参数错误',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  },

  async loadDetail() {
    this.setData({ loading: true })
    try {
      const detail = await request.get(`/inventory/balances/${this.data.id}/`)

      const material = detail.material || {}
      const warehouse = detail.warehouse || {}

      this.setData({
        detail: {
          ...detail,
          material_name:
            typeof material === 'string'
              ? material
              : material.name || '未知物资',
          material,
          warehouse_name:
            typeof warehouse === 'string'
              ? warehouse
              : warehouse.name || '未知仓库',
          warehouse
        },
        loading: false
      })
    } catch (error) {
      console.error('加载库存详情失败:', error)
      const msg =
        (error.data && (error.data.detail || error.data.message)) ||
        error.message ||
        '加载失败'
      wx.showToast({
        title: msg,
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  }
})


