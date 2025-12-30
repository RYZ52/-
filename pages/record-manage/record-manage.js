const inventoryService = require('../../services/inventory')

Page({
  touchData: {
    startX: 0,
    startY: 0,
    activeIndex: null,
    hasMoved: false
  },
  justSwiped: false,
  data: {
    activeTab: 'in',
    list: [],
    loading: false,
    empty: false,
    swipeXMap: {}, // 记录每个item的滑动位置
    deleteBtnWidthRpx: 160, // 删除按钮宽度（rpx）
    deleteBtnWidthPx: 0, // 删除按钮宽度（px），在onLoad时计算
    navBarHeight: 0 // 导航栏高度
  },

  onLoad() {
    // 计算导航栏高度，避免内容被遮挡
    const systemInfo = wx.getSystemInfoSync()
    const statusBarHeight = systemInfo.statusBarHeight || 0
    const navBarBaseHeight = 44
    const navBarHeight = statusBarHeight + navBarBaseHeight
    
    console.log('系统信息:', {
      statusBarHeight,
      navBarBaseHeight,
      navBarHeight,
      screenWidth: systemInfo.screenWidth,
      screenHeight: systemInfo.screenHeight
    })
    
    // 计算删除按钮的实际像素宽度
    const screenWidth = systemInfo.screenWidth
    // 750rpx = screenWidth px，所以 160rpx = 160 * screenWidth / 750 px
    const deleteBtnWidthPx = Math.floor(160 * screenWidth / 750)
    
    this.setData({ 
      deleteBtnWidthPx,
      navBarHeight: navBarHeight || 88 // 如果计算失败，使用默认值88px（约等于状态栏44px + 导航栏44px）
    })
    
    console.log('设置的导航栏高度:', this.data.navBarHeight)

    // 初始化触摸数据
    this.touchData = {
      startX: 0,
      startY: 0,
      activeIndex: null,
      hasMoved: false
    }
    this.justSwiped = false
    
    this.loadData()
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.loadData()
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ activeTab: tab })
    // 切换标签时收起所有滑动
    this.resetAllSwipe()
    this.loadData()
  },

  async loadData() {
    console.log('开始加载数据，当前标签:', this.data.activeTab)
    this.setData({ loading: true, empty: false })
    try {
      const service = this.data.activeTab === 'in' 
        ? inventoryService.getEntryList 
        : inventoryService.getOutList
      
      console.log('调用API服务:', this.data.activeTab === 'in' ? 'getEntryList' : 'getOutList')
      
      // 获取数据，支持分页
      const res = await service({
        page_size: 50, // 获取更多记录
        ordering: '-created_at' // 按创建时间倒序
      })
      
      console.log('API返回结果:', res)
      
      // 处理分页结果
      let dataList = []
      if (res && res.results) {
        dataList = res.results
        console.log('分页结果，数量:', dataList.length)
      } else if (Array.isArray(res)) {
        dataList = res
        console.log('数组结果，数量:', dataList.length)
      } else {
        console.warn('未知的数据格式:', res)
      }
      
      // 格式化数据
      const formattedList = dataList.map((item, index) => {
        // 处理嵌套对象
        const material = item.material || {}
        const warehouse = item.warehouse || {}
        const registeredBy = item.registered_by || {}
        
        // 正确获取物资名称
        let materialName = '未知物资'
        if (typeof material === 'string') {
          materialName = material
        } else if (material && material.name) {
          materialName = material.name
        } else if (item.material_name) {
          materialName = item.material_name
        }
        
        // 正确获取仓库名称
        let warehouseName = '未知仓库'
        if (typeof warehouse === 'string') {
          warehouseName = warehouse
        } else if (warehouse && warehouse.name) {
          warehouseName = warehouse.name
        } else if (item.warehouse_name) {
          warehouseName = item.warehouse_name
        }
        
        return {
          id: item.id,
          material_name: materialName,
          material: material,
          warehouse_name: warehouseName,
          warehouse: warehouse,
          quantity: item.quantity || 0,
          unit: item.unit || '件',
          supplier: item.supplier || '',
          receiver: item.receiver || '',
          store_location: item.store_location || '',
          entry_time: item.entry_time || item.created_at || '',
          out_time: item.out_time || item.created_at || '',
          created_at: item.created_at || '',
          status: item.status || 'draft',
          registered_by: registeredBy,
          unit_cost: item.unit_cost || 0,
          purpose: item.purpose || '',
          swipeX: 0 // 初始化滑动位置
        }
      })
      
      console.log('加载记录成功，数量:', formattedList.length)
      console.log('记录列表:', formattedList)
      
      this.setData({ 
        list: formattedList,
        empty: formattedList.length === 0
      })
    } catch (error) {
      console.error('加载记录失败:', error)
      console.error('错误详情:', error.data)
      const errorMsg = error.data?.detail || error.data?.message || error.message || '加载失败'
      wx.showToast({ 
        title: errorMsg, 
        icon: 'none',
        duration: 2000
      })
      this.setData({ 
        list: [],
        empty: true
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 查看详情
  viewDetail(e) {
    if (this.justSwiped) {
      return
    }
    // 如果当前有滑动打开的删除按钮，先收起
    const hasOpenSwipe = this.data.list.some(item => item.swipeX < 0)
    if (hasOpenSwipe) {
      this.resetAllSwipe()
      return
    }
    
    const id = e.currentTarget.dataset.id
    const type = e.currentTarget.dataset.type
    const url = type === 'in' 
      ? `/pages/record-manage/entry-detail/entry-detail?id=${id}`
      : `/pages/record-manage/out-detail/out-detail?id=${id}`
    wx.navigateTo({ url })
  },

  // 触摸开始
  onTouchStart(e) {
    if (this.data.activeTab !== 'in') return
    const index = e.currentTarget.dataset.index
    if (index === undefined) return
    const touch = e.touches[0]
    this.touchData.startX = touch.clientX
    this.touchData.startY = touch.clientY
    this.touchData.activeIndex = index
    this.touchData.hasMoved = false
    this.justSwiped = false
  },

  // 触摸移动
  onTouchMove(e) {
    if (this.data.activeTab !== 'in') return
    if (this.touchData.activeIndex === null || this.touchData.activeIndex === undefined) return
    const touch = e.touches[0]
    const deltaX = touch.clientX - this.touchData.startX
    const deltaY = touch.clientY - this.touchData.startY

    // 如果纵向滑动更大，认为是滚动，忽略
    if (!this.touchData.hasMoved && Math.abs(deltaY) > Math.abs(deltaX)) {
      this.touchData.activeIndex = null
      return
    }

    this.touchData.hasMoved = true
    let swipeX = deltaX
    if (swipeX > 0) {
      swipeX = 0
    }

    const maxOffset = -this.data.deleteBtnWidthPx
    if (swipeX < maxOffset) {
      swipeX = maxOffset
    }

    const list = this.data.list
    if (list[this.touchData.activeIndex]) {
      list[this.touchData.activeIndex].swipeX = swipeX
      this.setData({ list })
    }
  },

  // 触摸结束
  onTouchEnd() {
    if (this.data.activeTab !== 'in') return
    const index = this.touchData.activeIndex
    this.touchData.activeIndex = null

    if (index === null || index === undefined) return
    const list = this.data.list
    if (!list[index]) return

    const maxOffset = -this.data.deleteBtnWidthPx
    if (list[index].swipeX <= maxOffset / 2) {
      list[index].swipeX = maxOffset
      this.justSwiped = true
    } else {
      list[index].swipeX = 0
    }

    this.setData({ list })

    // 短暂锁定点击，避免误触
    if (this.justSwiped) {
      setTimeout(() => {
        this.justSwiped = false
      }, 200)
    }
  },

  // 点击列表空白区域，收起所有滑动
  onListTap() {
    if (this.data.activeTab !== 'in') return
    const hasOpenSwipe = this.data.list.some(item => item.swipeX < 0)
    if (hasOpenSwipe) {
      this.resetAllSwipe()
    }
  },

  // 重置所有滑动位置
  resetAllSwipe() {
    const list = this.data.list.map(item => ({
      ...item,
      swipeX: 0
    }))
    this.justSwiped = false
    this.setData({ list })
  },

  // 删除入库记录
  async deleteEntry(e) {
    const id = e.currentTarget.dataset.id
    const index = e.currentTarget.dataset.index
    const item = this.data.list[index]
    
    if (!item) {
      return
    }

    // 确认删除
    wx.showModal({
      title: '确认删除',
      content: `确定要删除"${item.material_name}"的入库记录吗？删除后库存将同步减少。`,
      confirmText: '删除',
      confirmColor: '#ff3b30',
      success: async (res) => {
        if (res.confirm) {
          // 显示加载提示
          wx.showLoading({
            title: '删除中...',
            mask: true
          })

          try {
            // 调用删除接口
            await inventoryService.deleteEntry(id)
            
            // 删除成功，刷新列表
            wx.showToast({
              title: '删除成功',
              icon: 'success',
              duration: 1500
            })
            
            // 重新加载数据
            await this.loadData()
          } catch (error) {
            console.error('删除失败:', error)
            const errorMsg = error.data?.detail || error.data?.message || error.message || '删除失败'
            wx.showToast({
              title: errorMsg,
              icon: 'none',
              duration: 2000
            })
          } finally {
            wx.hideLoading()
            // 收起滑动
            this.resetAllSwipe()
          }
        } else {
          // 取消删除，收起滑动
          this.resetAllSwipe()
        }
      }
    })
  }
})

