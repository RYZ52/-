const inventoryService = require('../../../services/inventory')
const request = require('../../../utils/request')

Page({
  data: {
    id: null,
    detail: null,
    loading: true
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ id: options.id })
      this.loadDetail()
    } else {
      wx.showToast({ title: '参数错误', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
    }
  },

  async loadDetail() {
    this.setData({ loading: true })
    try {
      const detail = await request.get(`/inventory/entries/${this.data.id}/`)
      
      // 处理嵌套对象
      const material = detail.material || {}
      const warehouse = detail.warehouse || {}
      const registeredBy = detail.registered_by || {}
      
      const quantity = detail.quantity || 0
      const unitCost = detail.unit_cost || 0
      const totalAmount = (quantity * unitCost).toFixed(2)
      
      this.setData({
        detail: {
          ...detail,
          material_name: typeof material === 'string' ? material : (material.name || '未知物资'),
          material: material,
          warehouse_name: typeof warehouse === 'string' ? warehouse : (warehouse.name || '未知仓库'),
          warehouse: warehouse,
          registered_by_name: typeof registeredBy === 'string' ? registeredBy : (registeredBy.username || registeredBy.name || '未知用户'),
          total_amount: totalAmount
        },
        loading: false
      })
    } catch (error) {
      console.error('加载详情失败:', error)
      wx.showToast({ 
        title: error.data?.detail || error.message || '加载失败', 
        icon: 'none' 
      })
      setTimeout(() => wx.navigateBack(), 1500)
    }
  }
})

