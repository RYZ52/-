const auth = require('../../utils/auth')
const store = require('../../store/index')
const config = require('../../config/env')

Page({
  data: {
    userInfo: {},
    useProduction: false,
    isLoggedIn: false,
    isDarkMode: false,
  },

  onLoad: function() {
    // 初始化环境状态
    this.setData({
      useProduction: config.USE_PRODUCTION
    })
  },

  onLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          auth.clearAuth()
          store.clearUserInfo()
          wx.reLaunch({
            url: '/pages/login/login'
          })
        }
      }
    })
  },

  toggleDarkMode() {
    this.setData({
      darkMode: !this.data.darkMode
    })
  },

  toggleEnvironment: function(e) {
    const useProduction = e.detail.value
    this.setData({
      useProduction: useProduction
    })
    // 切换到生产环境（阿里云服务器）或开发环境
    if (useProduction) {
      config.switchToProduction()
      wx.showToast({
        title: '已切换到生产环境',
        icon: 'success'
      })
    } else {
      config.switchToDevelopment()
      wx.showToast({
        title: '已切换到开发环境',
        icon: 'success'
      })
    }
  }
})

