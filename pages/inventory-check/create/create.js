// 创建盘点单页面
const stockcheckService = require('../../../services/stockcheck')
const inventoryService = require('../../../services/inventory')
const request = require('../../../utils/request')

Page({
  data: {
    warehouseId: null,
    warehouseIndex: 0,
    warehouses: [],
    materials: [],
    checkItems: [],
    loading: false,
    gainTotal: 0,
    lossTotal: 0
  },

  onLoad() {
    this.loadWarehouses()
  },

  // 加载仓库列表
  async loadWarehouses() {
    try {
      const warehouses = await request.get('/accounts/warehouses/')
      const list = warehouses.results || warehouses || []
      const warehouseId = list.length > 0 ? list[0].id : null
      this.setData({ 
        warehouses: list,
        warehouseId: warehouseId,
        warehouseIndex: 0
      })
      if (warehouseId) {
        this.loadMaterials(warehouseId)
      }
    } catch (error) {
      console.error('加载仓库列表失败:', error)
      wx.showToast({
        title: '加载仓库失败',
        icon: 'none'
      })
    }
  },

  // 选择仓库
  onWarehouseChange(e) {
    const index = parseInt(e.detail.value)
    const warehouse = this.data.warehouses[index]
    if (warehouse) {
      this.setData({ 
        warehouseId: warehouse.id,
        warehouseIndex: index
      })
      this.loadMaterials(warehouse.id)
    }
  },

  // 加载物资列表
  async loadMaterials(warehouseId) {
    try {
      this.setData({ loading: true })
      // 获取该仓库的库存余额
      const balances = await inventoryService.getBalanceList({
        warehouse: warehouseId
      })
      const list = balances.results || balances || []
      
      // 转换为盘点项
      const checkItems = list.map(item => ({
        materialId: item.material,
        materialName: item.material_name || (item.material && item.material.name) || '未知物资',
        bookQuantity: item.quantity,
        realQuantity: item.quantity,
        unit: (item.material && item.material.unit) || '件'
      }))
      
      const { gainTotal, lossTotal } = this.calculateDifference(checkItems)
      this.setData({ 
        checkItems: checkItems,
        gainTotal: gainTotal,
        lossTotal: lossTotal,
        loading: false
      })
    } catch (error) {
      console.error('加载物资列表失败:', error)
      wx.showToast({
        title: '加载物资失败',
        icon: 'none'
      })
      this.setData({ loading: false })
    }
  },

  // 修改实际数量
  onQuantityChange(e) {
    const index = e.currentTarget.dataset.index
    const value = parseInt(e.detail.value) || 0
    const checkItems = this.data.checkItems
    checkItems[index].realQuantity = value
    const { gainTotal, lossTotal } = this.calculateDifference(checkItems)
    this.setData({ 
      checkItems: checkItems,
      gainTotal: gainTotal,
      lossTotal: lossTotal
    })
  },

  // 增加数量
  increaseQuantity(e) {
    const index = e.currentTarget.dataset.index
    const checkItems = this.data.checkItems
    checkItems[index].realQuantity = (checkItems[index].realQuantity || 0) + 1
    const { gainTotal, lossTotal } = this.calculateDifference(checkItems)
    this.setData({ 
      checkItems: checkItems,
      gainTotal: gainTotal,
      lossTotal: lossTotal
    })
  },

  // 减少数量
  decreaseQuantity(e) {
    const index = e.currentTarget.dataset.index
    const checkItems = this.data.checkItems
    if (checkItems[index].realQuantity > 0) {
      checkItems[index].realQuantity = checkItems[index].realQuantity - 1
      const { gainTotal, lossTotal } = this.calculateDifference(checkItems)
      this.setData({ 
        checkItems: checkItems,
        gainTotal: gainTotal,
        lossTotal: lossTotal
      })
    }
  },

  // 计算盘盈盘亏
  calculateDifference(checkItems) {
    let gainTotal = 0
    let lossTotal = 0
    
    checkItems.forEach(item => {
      const diff = item.realQuantity - item.bookQuantity
      if (diff > 0) {
        gainTotal += diff
      } else if (diff < 0) {
        lossTotal += Math.abs(diff)
      }
    })
    
    return { gainTotal, lossTotal }
  },

  // 保存草稿
  async saveDraft() {
    if (!this.data.warehouseId) {
      wx.showToast({
        title: '请选择仓库',
        icon: 'none'
      })
      return
    }

    this.setData({ loading: true })
    try {
      const items = this.data.checkItems.map(item => ({
        material: item.materialId,
        book_quantity: item.bookQuantity,
        real_quantity: item.realQuantity
      }))

      await stockcheckService.createCheck({
        warehouse: this.data.warehouseId,
        status: 'draft',
        items: items
      })

      wx.showToast({
        title: '保存成功',
        icon: 'success'
      })

      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    } catch (error) {
      console.error('保存失败:', error)
      wx.showToast({
        title: error.message || '保存失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 提交审核
  async submitCheck() {
    if (!this.data.warehouseId) {
      wx.showToast({
        title: '请选择仓库',
        icon: 'none'
      })
      return
    }

    this.setData({ loading: true })
    try {
      const items = this.data.checkItems.map(item => ({
        material: item.materialId,
        book_quantity: item.bookQuantity,
        real_quantity: item.realQuantity
      }))

      await stockcheckService.createCheck({
        warehouse: this.data.warehouseId,
        status: 'pending',
        items: items
      })

      wx.showToast({
        title: '提交成功',
        icon: 'success'
      })

      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    } catch (error) {
      console.error('提交失败:', error)
      wx.showToast({
        title: error.message || '提交失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  }
})

