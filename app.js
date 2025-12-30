// app.js - 小程序入口文件
// 导入工具模块
const auth = require('./utils/auth')  // 登录认证工具
const store = require('./store/index')  // 全局状态管理

/**
 * 小程序全局应用实例
 * 用于管理应用生命周期、全局数据和全局方法
 */
App({
  /**
   * 应用启动时执行的初始化逻辑
   * 生命周期：从启动到销毁只执行一次
   */
  onLaunch() {
    console.log('小程序启动')
    
    // 检查用户登录状态
    if (auth.isLoggedIn()) {
      // 如果已登录，获取并同步用户信息到全局状态
      const userInfo = auth.getUserInfo()
      if (userInfo) {
        store.setUserInfo(userInfo)
        console.log('用户已登录，同步用户信息到全局状态')
      }
    }
  },

  /**
   * 全局共享数据
   * 可在所有页面中访问：getApp().globalData
   */
  globalData: {
    userInfo: null  // 当前登录用户信息
  }
})
