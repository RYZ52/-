/**
 * store/index.js - 全局状态管理模块
 * 用于管理小程序全局共享状态，提供统一的数据访问接口
 * 结合本地存储，实现状态持久化
 */

// 导入认证工具
const auth = require('../utils/auth')

/**
 * 全局状态管理实例
 * 采用单例模式，确保应用中只有一个状态管理器实例
 */
const store = {
  /**
   * 全局状态属性
   */
  userInfo: null,  // 当前登录用户信息
  stockSummary: null,  // 库存概览统计数据
  
  /**
   * 初始化状态管理器
   * 从本地存储加载初始状态
   */
  init() {
    console.log('全局状态管理器初始化')
    // 使用异步方法加载用户信息，避免阻塞界面
    auth.getUserInfoAsync().then(userInfo => {
      this.userInfo = userInfo
    }).catch(err => {
      console.error('初始化加载用户信息失败:', err)
    })
  },
  
  /**
   * 设置用户信息
   * @param {Object} userInfo - 用户信息对象
   * @returns {void}
   */
  setUserInfo(userInfo) {
    this.userInfo = userInfo
    auth.setUserInfo(userInfo)  // 同步到本地存储
    console.log('用户信息已更新:', userInfo)
  },
  
  /**
   * 获取用户信息
   * 优先从内存获取，内存中不存在则从本地存储加载
   * @returns {Object|null} 用户信息对象或null
   */
  getUserInfo() {
    // 优先从内存获取，避免频繁访问本地存储
    return this.userInfo || null
  },
  
  /**
   * 清除用户信息
   * 同时清除内存和本地存储中的用户信息
   * @returns {void}
   */
  clearUserInfo() {
    this.userInfo = null
    auth.clearAuth()  // 清除本地存储的认证信息
    console.log('用户信息已清除')
  },
  
  /**
   * 设置库存概览数据
   * @param {Object} summary - 库存概览统计数据
   * @returns {void}
   */
  setStockSummary(summary) {
    this.stockSummary = summary
    console.log('库存概览数据已更新')
  }
}

// 自动初始化状态管理器
store.init()

// 导出状态管理实例
module.exports = store

