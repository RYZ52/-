const inventoryService = require('../../services/inventory')
const request = require('../../utils/request')
const store = require('../../store/index')

Page({
  data: {
    form: {
      material_name: '',
      quantity: '',
      unit: '',
      recipient: '',
      purpose: ''
    },
    loading: false
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({
      [`form.${field}`]: e.detail.value
    })
  },

  async onSubmit() {
    const { form } = this.data
    
    // 验证必填项
    if (!form.material_name || !form.quantity || !form.receiver || !form.purpose) {
      wx.showToast({ title: '请填写完整信息（物资名称、数量、领用人、用途均为必填）', icon: 'none' })
      return
    }
    
    // 验证数量
    const quantityNum = Number(form.quantity)
    if (isNaN(quantityNum) || quantityNum <= 0 || !Number.isInteger(quantityNum)) {
      wx.showToast({ title: '请输入有效的正整数', icon: 'none' })
      return
    }
    
    this.setData({ loading: true })
    try {
      // 1. 获取组织信息
      const userInfo = store.getUserInfo()
      if (!userInfo || !userInfo.organization) {
        wx.showToast({ title: '请先登录', icon: 'none' })
        this.setData({ loading: false })
        return
      }
      
      const orgId = typeof userInfo.organization === 'object' 
        ? userInfo.organization.id 
        : userInfo.organization
      
      if (!orgId) {
        wx.showToast({ title: '无法获取组织信息，请重新登录', icon: 'none' })
        this.setData({ loading: false })
        return
      }
      
      // 2. 根据物资名称查找物资ID
      let materialId = null
      const materialName = form.material_name.trim()
      
      try {
        // 先尝试查找现有物资
        const materials = await inventoryService.getMaterialList({
          name: materialName
        })
        
        let materialList = []
        if (materials && materials.results) {
          materialList = materials.results
        } else if (Array.isArray(materials)) {
          materialList = materials
        }
        
        if (materialList.length > 0) {
          // 查找同一组织的物资
          const matched = materialList.find(m => {
            const mOrgId = typeof m.organization === 'object' ? m.organization.id : m.organization
            return mOrgId === orgId
          })
          
          if (matched) {
            materialId = matched.id
            // 使用物资的单位
            this.setData({
              'form.unit': matched.unit || form.unit || '件'
            })
          }
        }
        
        if (!materialId) {
          wx.showToast({ title: '未找到该物资，请先入库', icon: 'none' })
          this.setData({ loading: false })
          return
        }
      } catch (err) {
        console.error('查找物资失败:', err)
        wx.showToast({ title: '查找物资失败，请重试', icon: 'none' })
        this.setData({ loading: false })
        return
      }
      
      // 3. 获取仓库ID
      let warehouseId = null
      try {
        const warehouses = await request.get('/accounts/warehouses/')
        let warehouseList = []
        if (warehouses && warehouses.results) {
          warehouseList = warehouses.results
        } else if (Array.isArray(warehouses)) {
          warehouseList = warehouses
        }
        
        if (warehouseList.length > 0) {
          warehouseId = warehouseList[0].id
        } else {
          // 如果没有仓库，自动创建默认仓库
          const newWarehouse = await request.post('/accounts/warehouses/', {
            name: '默认仓库',
            location: '',
            description: '系统自动创建的默认仓库',
            organization: orgId
          })
          if (newWarehouse && newWarehouse.id) {
            warehouseId = newWarehouse.id
          } else {
            throw new Error('创建仓库失败')
          }
        }
        
        if (!warehouseId) {
          throw new Error('无法获取仓库信息')
        }
      } catch (err) {
        console.error('获取仓库失败:', err)
        wx.showToast({ title: '获取仓库失败，请重试', icon: 'none' })
        this.setData({ loading: false })
        return
      }
      
      // 4. 格式化日期时间
      const outTime = new Date().toISOString().split('.')[0]
      
      // 5. 构建提交数据
      const submitData = {
        material: materialId,
        warehouse: warehouseId,
        quantity: quantityNum,
        unit: form.unit || '件',
        receiver: form.receiver || '',
        purpose: form.purpose || '',
        out_time: outTime
      }
      
      console.log('提交出库数据:', JSON.stringify(submitData, null, 2))
      
      // 6. 提交出库请求
      const result = await inventoryService.createOut(submitData)
      console.log('出库成功，返回结果:', result)
      
      wx.showToast({ title: '提交成功', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 1500)
    } catch (error) {
      console.error('出库失败:', error)
      let errorMsg = '提交失败'
      if (error.data) {
        if (typeof error.data === 'string') {
          errorMsg = error.data
        } else if (error.data.detail) {
          errorMsg = error.data.detail
        } else if (error.data.message) {
          errorMsg = error.data.message
        } else {
          const firstKey = Object.keys(error.data)[0]
          if (firstKey && Array.isArray(error.data[firstKey])) {
            errorMsg = error.data[firstKey][0]
          }
        }
      } else if (error.message) {
        errorMsg = error.message
      }
      
      wx.showToast({ title: errorMsg, icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  }
})

