// 盘点详情页面
const stockcheckService = require('../../services/stockcheck')
const auth = require('../../utils/auth')

Page({
  data: {
    id: '',
    detail: null,
    status_text: '',
    loading: false,
    submitting: false,
    approving: false,
    canSubmit: false,
    canApprove: false
  },

  onLoad(options) {
    if (options.id) {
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

  // 加载盘点详情
  async loadDetail() {
    this.setData({ loading: true })
    try {
      const res = await stockcheckService.getCheckDetail(this.data.id)
      const detail = res || {}
      
      // 计算统计数据
      const stats = this.calculateStats(detail.items || [])
      detail.items_count = stats.total
      detail.normal_count = stats.normal
      detail.diff_count = stats.diff
      detail.total_diff = stats.total_diff
      
      // 格式化状态文本
      const status_text = this.getStatusText(detail.status)
      
      // 检查用户权限
      const userInfo = auth.getUserInfo()
      const canSubmit = detail.status === 'draft' && userInfo && userInfo.role
      const canApprove = detail.status === 'pending' && userInfo && userInfo.role === 'admin'
      
      this.setData({
        detail,
        status_text,
        canSubmit,
        canApprove
      })
    } catch (error) {
      console.error('加载盘点详情失败:', error)
      wx.showToast({
        title: error.message || '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 计算统计数据
  calculateStats(items) {
    let total = items.length
    let normal = 0
    let diff = 0
    let total_diff = 0
    
    items.forEach(item => {
      const qty_diff = (item.check_qty || 0) - (item.stock_qty || 0)
      item.qty_diff = qty_diff
      
      if (qty_diff === 0) {
        normal++
      } else {
        diff++
        total_diff += qty_diff
      }
    })
    
    return { total, normal, diff, total_diff }
  },

  // 获取状态文本
  getStatusText(status) {
    const statusMap = {
      'draft': '草稿',
      'pending': '待审核',
      'approved': '已通过',
      'rejected': '已拒绝'
    }
    return statusMap[status] || status
  },

  // 提交审核
  async submitCheck() {
    wx.showModal({
      title: '确认提交',
      content: '确定要提交该盘点单进行审核吗？提交后将无法修改。',
      confirmText: '确认提交',
      cancelText: '取消',
      success: async (res) => {
        if (res.confirm) {
          this.setData({ submitting: true })
          try {
            await stockcheckService.submitCheck(this.data.id)
            wx.showToast({
              title: '提交成功',
              icon: 'success'
            })
            // 重新加载数据
            setTimeout(() => {
              this.loadDetail()
            }, 1500)
          } catch (error) {
            console.error('提交审核失败:', error)
            wx.showToast({
              title: error.message || '提交失败',
              icon: 'none'
            })
          } finally {
            this.setData({ submitting: false })
          }
        }
      }
    })
  },

  // 审核通过
  async approveCheck() {
    wx.showModal({
      title: '确认审核',
      content: '确定要审核通过该盘点单吗？审核后将更新系统库存。',
      confirmText: '确认通过',
      cancelText: '取消',
      success: async (res) => {
        if (res.confirm) {
          this.setData({ approving: true })
          try {
            await stockcheckService.approveCheck(this.data.id)
            wx.showToast({
              title: '审核通过',
              icon: 'success'
            })
            // 重新加载数据
            setTimeout(() => {
              this.loadDetail()
            }, 1500)
          } catch (error) {
            console.error('审核通过失败:', error)
            wx.showToast({
              title: error.message || '审核失败',
              icon: 'none'
            })
          } finally {
            this.setData({ approving: false })
          }
        }
      }
    })
  }
})
