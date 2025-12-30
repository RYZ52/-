// 入库登记页面
const inventoryService = require('../../services/inventory')
const validator = require('../../utils/validator')
const request = require('../../utils/request')

Page({
  data: {
    form: {
      material_name: '',
      specification: '',
      quantity: '',
      unit: '件',
      entry_time: '',
      entry_date: '',
      entry_time_only: '',
      supplier: '',
      location: '',
      price: '',
      attachments: []
    },
    units: ['件', '箱', '套', '台', '个'],
    loading: false,
    navBarHeight: 0 // 导航栏高度
  },

  onLoad() {
    // 计算导航栏高度，避免内容被遮挡
    const systemInfo = wx.getSystemInfoSync()
    const statusBarHeight = systemInfo.statusBarHeight || 0
    const navBarBaseHeight = 44
    const navBarHeight = statusBarHeight + navBarBaseHeight
    
    // 初始化日期和时间
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const hour = String(now.getHours()).padStart(2, '0')
    const minute = String(now.getMinutes()).padStart(2, '0')
    
    const entryDate = `${year}-${month}-${day}`
    const entryTimeOnly = `${hour}:${minute}`
    const entryTime = `${entryDate}T${entryTimeOnly}:00`
    
    this.setData({
      'form.entry_date': entryDate,
      'form.entry_time_only': entryTimeOnly,
      'form.entry_time': entryTime,
      navBarHeight: navBarHeight
    })
  },

  // 格式化日期时间
  formatDateTime(date) {
    const d = new Date(date)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hour = String(d.getHours()).padStart(2, '0')
    const minute = String(d.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day}T${hour}:${minute}`
  },

  // 输入处理
  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({
      [`form.${field}`]: e.detail.value
    })
  },

  // 选择单位
  onUnitChange(e) {
    this.setData({
      'form.unit': this.data.units[e.detail.value]
    })
  },

  // 选择日期
  onDateChange(e) {
    const entryDate = e.detail.value
    const entryTimeOnly = this.data.form.entry_time_only || '00:00'
    const entryTime = `${entryDate}T${entryTimeOnly}:00`
    
    this.setData({
      'form.entry_date': entryDate,
      'form.entry_time': entryTime
    })
  },

  // 选择时间
  onTimeOnlyChange(e) {
    const entryTimeOnly = e.detail.value
    const entryDate = this.data.form.entry_date || new Date().toISOString().split('T')[0]
    const entryTime = `${entryDate}T${entryTimeOnly}:00`
    
    this.setData({
      'form.entry_time_only': entryTimeOnly,
      'form.entry_time': entryTime
    })
  },

  // 上传附件
  async onUploadFile() {
    try {
      const res = await wx.chooseImage({
        count: 9,
        sizeType: ['original', 'compressed'],
        sourceType: ['album', 'camera']
      })
      
      // 这里应该上传到服务器，暂时只保存路径
      const attachments = this.data.form.attachments.concat(res.tempFilePaths)
      this.setData({
        'form.attachments': attachments
      })
    } catch (error) {
      console.error('选择图片失败:', error)
    }
  },

  // 取消操作
  onCancel() {
    wx.showModal({
      title: '提示',
      content: '确定要取消入库登记吗？未保存的数据将丢失',
      confirmText: '确定',
      cancelText: '继续填写',
      success: (res) => {
        if (res.confirm) {
          wx.navigateBack()
        }
      }
    })
  },

  // 提交表单
  async onSubmit() {
    const { form } = this.data
    
    // 验证必填项
    if (!form.material_name || !form.material_name.trim()) {
      wx.showToast({ title: '请输入物资名称', icon: 'none' })
      return
    }
    
    // 验证数量
    if (!form.quantity || form.quantity.trim() === '') {
      wx.showToast({ title: '请输入数量', icon: 'none' })
      return
    }
    
    const quantityNum = Number(form.quantity)
    if (isNaN(quantityNum) || quantityNum <= 0 || !Number.isInteger(quantityNum)) {
      wx.showToast({ title: '请输入有效的正整数', icon: 'none' })
      return
    }
    
    this.setData({ loading: true })
    try {
      const request = require('../../utils/request')
      const store = require('../../store/index')
      
      // 1. 获取或创建 Material
      let materialId = null
      const userInfo = store.getUserInfo()
      if (!userInfo || !userInfo.organization) {
        wx.showToast({ title: '请先登录', icon: 'none' })
        this.setData({ loading: false })
        return
      }
      
      // 获取 organization ID（可能是对象或ID）
      const orgId = typeof userInfo.organization === 'object' 
        ? userInfo.organization.id 
        : userInfo.organization
      
      if (!orgId) {
        wx.showToast({ title: '无法获取组织信息，请重新登录', icon: 'none' })
        this.setData({ loading: false })
        return
      }
      
      try {
        const materialName = form.material_name.trim()
        const materialSpec = form.specification || ''
        
        // 先尝试查找现有物资（精确匹配名称和规格）
        const materials = await inventoryService.getMaterialList({
          name: materialName
        })
        
        // 处理分页结果
        let materialList = []
        if (materials && materials.results) {
          materialList = materials.results
        } else if (Array.isArray(materials)) {
          materialList = materials
        }
        
        // 查找匹配的物资（同一组织、相同名称和规格）
        if (materialList.length > 0) {
          const matched = materialList.find(m => {
            const mOrgId = typeof m.organization === 'object' ? m.organization.id : m.organization
            const mSpec = m.specification || ''
            return mOrgId === orgId && mSpec === materialSpec
          })
          
          if (matched) {
            materialId = matched.id
          }
        }
        
        // 如果没找到，尝试创建新物资
        if (!materialId) {
          const materialData = {
            name: materialName,
            specification: materialSpec,
            unit: form.unit || '件',
            default_price: form.price ? parseFloat(form.price) : 0,
            organization: orgId
          }
          
          try {
            const newMaterial = await request.post('/inventory/materials/', materialData)
            if (newMaterial && newMaterial.id) {
              materialId = newMaterial.id
            }
          } catch (createErr) {
            // 如果创建失败是因为重复（unique_together 约束），重新查找
            if (createErr.statusCode === 400 && createErr.data && createErr.data.non_field_errors) {
              const errorMsg = createErr.data.non_field_errors[0] || ''
              if (errorMsg.includes('已存在') || errorMsg.includes('unique') || errorMsg.includes('重复')) {
                // 重新查找一次
                const retryMaterials = await inventoryService.getMaterialList({
                  name: materialName
                })
                let retryList = []
                if (retryMaterials && retryMaterials.results) {
                  retryList = retryMaterials.results
                } else if (Array.isArray(retryMaterials)) {
                  retryList = retryMaterials
                }
                
                const retryMatched = retryList.find(m => {
                  const mOrgId = typeof m.organization === 'object' ? m.organization.id : m.organization
                  const mSpec = m.specification || ''
                  return mOrgId === orgId && mSpec === materialSpec
                })
                
                if (retryMatched) {
                  materialId = retryMatched.id
                } else {
                  throw createErr
                }
              } else {
                throw createErr
              }
            } else {
              throw createErr
            }
          }
        }
        
        if (!materialId) {
          throw new Error('无法获取或创建物资')
        }
      } catch (err) {
        console.error('处理物资失败:', err)
        console.error('错误详情:', err.data)
        
        // 提取详细的错误信息
        let errorMsg = '处理物资信息失败'
        if (err.data) {
          if (typeof err.data === 'string') {
            errorMsg = err.data
          } else if (err.data.detail) {
            errorMsg = err.data.detail
          } else if (err.data.message) {
            errorMsg = err.data.message
          } else if (err.data.non_field_errors && Array.isArray(err.data.non_field_errors) && err.data.non_field_errors.length > 0) {
            errorMsg = err.data.non_field_errors[0]
          } else {
            // 获取第一个字段错误
            const firstKey = Object.keys(err.data)[0]
            if (firstKey) {
              const fieldErrors = err.data[firstKey]
              if (Array.isArray(fieldErrors) && fieldErrors.length > 0) {
                errorMsg = `${firstKey}: ${fieldErrors[0]}`
              } else if (typeof fieldErrors === 'string') {
                errorMsg = `${firstKey}: ${fieldErrors}`
              }
            }
          }
        } else if (err.message) {
          errorMsg = err.message
        }
        
        wx.showToast({ 
          title: errorMsg, 
          icon: 'none',
          duration: 3000
        })
        this.setData({ loading: false })
        return
      }
      
      // 2. 获取或创建仓库
      let warehouseId = null
      try {
        // 先尝试获取现有仓库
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
          const userInfo = store.getUserInfo()
          const orgId = typeof userInfo.organization === 'object' 
            ? userInfo.organization.id 
            : userInfo.organization
          
          if (!orgId) {
            throw new Error('无法获取组织信息')
          }
          
          try {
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
          } catch (createErr) {
            console.error('创建仓库失败:', createErr)
            // 如果创建失败是因为重复，重新获取
            if (createErr.statusCode === 400 && createErr.data && createErr.data.non_field_errors) {
              const retryWarehouses = await request.get('/accounts/warehouses/')
              let retryList = []
              if (retryWarehouses && retryWarehouses.results) {
                retryList = retryWarehouses.results
              } else if (Array.isArray(retryWarehouses)) {
                retryList = retryWarehouses
              }
              if (retryList.length > 0) {
                warehouseId = retryList[0].id
              } else {
                throw new Error('无法获取或创建仓库')
              }
            } else {
              throw new Error('创建仓库失败，请稍后重试')
            }
          }
        }
        
        if (!warehouseId) {
          throw new Error('无法获取仓库信息')
        }
      } catch (err) {
        console.error('获取仓库失败:', err)
        const errorMsg = err.data?.detail || err.data?.message || err.message || '获取仓库失败'
        wx.showToast({ 
          title: errorMsg, 
          icon: 'none',
          duration: 3000
        })
        this.setData({ loading: false })
        return
      }
      
      // 3. 格式化日期时间（后端需要 ISO 格式）
      let entryTime = form.entry_time
      if (entryTime) {
        // 处理日期时间格式
        // 如果是 datetime-local 格式 (YYYY-MM-DDTHH:mm)，转换为 ISO 格式
        if (entryTime.includes('T')) {
          // 确保有时间部分
          const parts = entryTime.split('T')
          if (parts.length === 2) {
            const datePart = parts[0]
            let timePart = parts[1]
            // 确保时间格式完整 (HH:mm:ss)
            if (timePart.split(':').length === 2) {
              timePart = timePart + ':00'
            }
            entryTime = `${datePart}T${timePart}`
          }
        } else {
          // 如果只有日期，添加时间部分
          entryTime = entryTime + 'T00:00:00'
        }
      } else {
        // 如果没有选择时间，使用当前时间
        entryTime = new Date().toISOString().split('.')[0] // 去掉毫秒
      }
      
      console.log('格式化后的入库时间:', entryTime)
      
      // 4. 构建提交数据（匹配后端模型字段）
      const submitData = {
        material: materialId,
        warehouse: warehouseId,
        quantity: quantityNum,
        unit: form.unit || '件',
        supplier: form.supplier || '',
        store_location: form.location || '', // location -> store_location
        unit_cost: form.price ? parseFloat(form.price) : 0, // price -> unit_cost
        entry_time: entryTime
      }
      
      console.log('提交入库数据:', JSON.stringify(submitData, null, 2))
      
      try {
        const result = await inventoryService.createEntry(submitData)
        console.log('入库成功，返回结果:', result)
        
        if (result && result.id) {
          wx.showToast({
            title: '提交成功',
            icon: 'success',
            duration: 2000
          })
          
          // 延迟返回，确保用户看到成功提示
          setTimeout(() => {
            // 返回上一页并刷新
            const pages = getCurrentPages()
            if (pages.length > 1) {
              const prevPage = pages[pages.length - 2]
              // 如果上一页有刷新方法，调用它
              if (prevPage && typeof prevPage.loadData === 'function') {
                prevPage.loadData()
              } else if (prevPage && typeof prevPage.onShow === 'function') {
                prevPage.onShow()
              }
            }
            wx.navigateBack({
              success: () => {
                console.log('返回上一页成功')
              },
              fail: (err) => {
                console.error('返回上一页失败:', err)
                // 如果返回失败，跳转到首页
                wx.switchTab({
                  url: '/pages/home/home'
                })
              }
            })
          }, 2000)
        } else {
          throw new Error('保存失败：未返回记录ID')
        }
      } catch (saveError) {
        console.error('保存入库记录失败:', saveError)
        throw saveError
      }
    } catch (error) {
      console.error('提交失败:', error)
      let errorMsg = '提交失败'
      if (error.data) {
        if (typeof error.data === 'string') {
          errorMsg = error.data
        } else if (error.data.detail) {
          errorMsg = error.data.detail
        } else if (error.data.message) {
          errorMsg = error.data.message
        } else if (error.data.non_field_errors) {
          errorMsg = error.data.non_field_errors[0]
        } else {
          // 获取第一个字段错误
          const firstKey = Object.keys(error.data)[0]
          if (firstKey && Array.isArray(error.data[firstKey])) {
            errorMsg = error.data[firstKey][0]
          }
        }
      } else if (error.message) {
        errorMsg = error.message
      }
      
      wx.showToast({
        title: errorMsg,
        icon: 'none',
        duration: 2000
      })
    } finally {
      this.setData({ loading: false })
    }
  }
})

