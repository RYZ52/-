// 认证工具
const constants = require('../config/constants')

/**
 * 获取 Token
 */
function getToken() {
  return wx.getStorageSync(constants.STORAGE_KEYS.TOKEN) || ''
}

/**
 * 设置 Token
 */
function setToken(token) {
  wx.setStorageSync(constants.STORAGE_KEYS.TOKEN, token)
}

/**
 * 获取用户信息
 */
function getUserInfo() {
  return wx.getStorageSync(constants.STORAGE_KEYS.USER_INFO) || null
}

/**
 * 设置用户信息
 */
function setUserInfo(userInfo) {
  wx.setStorageSync(constants.STORAGE_KEYS.USER_INFO, userInfo)
}

/**
 * 清除认证信息
 */
function clearAuth() {
  wx.removeStorageSync(constants.STORAGE_KEYS.TOKEN)
  wx.removeStorageSync(constants.STORAGE_KEYS.USER_INFO)
  wx.removeStorageSync(constants.STORAGE_KEYS.REFRESH_TOKEN)
}

/**
 * 检查是否已登录
 */
function isLoggedIn() {
  return !!getToken()
}

/**
 * 检查是否为管理员
 */
function isAdmin() {
  const userInfo = getUserInfo()
  return userInfo && userInfo.role === constants.USER_ROLE.ADMIN
}

// 异步版本的方法，避免阻塞界面
const asyncMethods = {
  /**
   * 异步获取Token
   */
  getTokenAsync() {
    return new Promise((resolve) => {
      wx.getStorage({
        key: constants.STORAGE_KEYS.TOKEN,
        success: (res) => resolve(res.data || ''),
        fail: () => resolve('')
      })
    })
  },

  /**
   * 异步设置Token
   */
  setTokenAsync(token) {
    return new Promise((resolve) => {
      wx.setStorage({
        key: constants.STORAGE_KEYS.TOKEN,
        data: token,
        success: resolve,
        fail: resolve
      })
    })
  },

  /**
   * 异步获取用户信息
   */
  getUserInfoAsync() {
    return new Promise((resolve) => {
      wx.getStorage({
        key: constants.STORAGE_KEYS.USER_INFO,
        success: (res) => resolve(res.data || null),
        fail: () => resolve(null)
      })
    })
  },

  /**
   * 异步设置用户信息
   */
  setUserInfoAsync(userInfo) {
    return new Promise((resolve) => {
      wx.setStorage({
        key: constants.STORAGE_KEYS.USER_INFO,
        data: userInfo,
        success: resolve,
        fail: resolve
      })
    })
  },

  /**
   * 异步清除认证信息
   */
  clearAuthAsync() {
    return new Promise((resolve) => {
      const keys = [constants.STORAGE_KEYS.TOKEN, constants.STORAGE_KEYS.USER_INFO, constants.STORAGE_KEYS.REFRESH_TOKEN]
      let count = 0
      
      const removeNext = () => {
        if (count >= keys.length) {
          resolve()
          return
        }
        wx.removeStorage({
          key: keys[count],
          success: () => {
            count++
            removeNext()
          },
          fail: () => {
            count++
            removeNext()
          }
        })
      }
      
      removeNext()
    })
  }
}

module.exports = {
  getToken,
  setToken,
  getUserInfo,
  setUserInfo,
  clearAuth,
  isLoggedIn,
  isAdmin,
  ...asyncMethods
}

