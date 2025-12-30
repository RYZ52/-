// 环境配置
// 说明：
// - 在电脑上的微信开发者工具里调试：访问本机 127.0.0.1
// - 在真机调试 / 手机上调试：自动检测或使用手动配置的局域网 IP

// 使用异步方式获取系统信息，避免阻塞界面
let isDevtools = true

// 初始化检测开发工具环境
wx.getSystemInfo({
  success: (res) => {
    isDevtools = res.platform === 'devtools'
  },
  fail: () => {
    isDevtools = true // 默认当作开发工具
  }
})

// 从本地存储获取保存的IP地址，如果没有则使用默认值
const savedIp = wx.getStorageSync('LAN_IP') || '192.168.1.100'

// 从本地存储获取是否使用生产环境
const useProduction = wx.getStorageSync('USE_PRODUCTION') || false

// 阿里云服务器地址（生产环境）
const ALIYUN_SERVER_URL = 'http://120.55.248.252:8000/api'

const config = {
  // API 基础地址：默认使用本地服务器地址
  API_BASE_URL: useProduction
    ? ALIYUN_SERVER_URL
    : 'http://127.0.0.1:8000/api',
  
  // 是否使用生产环境
  USE_PRODUCTION: useProduction,

  // 请求超时时间（毫秒）——登录等操作给更长一点，避免频繁超时
  TIMEOUT: 20000,

  // 是否开启调试
  DEBUG: true,
  
  // 获取当前使用的局域网IP
  getLAN_IP() {
    return wx.getStorageSync('LAN_IP') || '192.168.1.100'
  },
  
  // 保存局域网IP到本地存储
  setLAN_IP(ip) {
    wx.setStorageSync('LAN_IP', ip)
    // 更新API_BASE_URL（仅当不在生产环境时）
    if (!this.USE_PRODUCTION) {
      this.API_BASE_URL = `http://${ip}:8000/api`
    }
  },
  
  // 切换到生产环境（阿里云服务器）
  switchToProduction(serverUrl) {
    const prodUrl = serverUrl || ALIYUN_SERVER_URL
    wx.setStorageSync('USE_PRODUCTION', true)
    wx.setStorageSync('ALIYUN_SERVER_URL', prodUrl)
    this.USE_PRODUCTION = true
    this.API_BASE_URL = prodUrl
  },
  
  // 切换到开发环境
  switchToDevelopment() {
    wx.setStorageSync('USE_PRODUCTION', false)
    this.USE_PRODUCTION = false
    // 更新API_BASE_URL为开发环境地址
    const currentSavedIp = wx.getStorageSync('LAN_IP') || '192.168.1.100'
    this.API_BASE_URL = isDevtools
      ? 'http://127.0.0.1:8000/api'
      : `http://${currentSavedIp}:8000/api`
  },
  
  // 自动检测局域网IP（通过尝试连接常见IP段）
  autoDetectLAN_IP(callback) {
    // 常见的局域网IP段，只尝试前20个IP，避免过多请求导致界面卡住
    const ipSegments = ['192.168.1', '192.168.0', '192.168.10']
    let detectedIp = null
    let count = 0
    let requestCount = 0
    const maxRequests = 50 // 限制最大请求数，避免性能问题
    
    const tryNextIp = () => {
      if (count >= ipSegments.length || requestCount >= maxRequests) {
        callback(detectedIp || savedIp)
        return
      }
      
      const baseIp = ipSegments[count]
      let ipIndex = 1
      const maxIndex = Math.min(20, 255) // 只尝试每个网段的前20个IP
      
      const tryIp = () => {
        if (ipIndex > maxIndex || requestCount >= maxRequests) {
          count++
          tryNextIp()
          return
        }
        
        const testIp = `${baseIp}.${ipIndex}`
        const testUrl = `http://${testIp}:8000/api/`
        requestCount++
        
        wx.request({
          url: testUrl,
          method: 'GET',
          timeout: 200, // 缩短超时时间，加快检测
          success: () => {
            detectedIp = testIp
            config.setLAN_IP(testIp)
            callback(testIp)
          },
          fail: () => {
            ipIndex++
            tryIp()
          }
        })
      }
      
      tryIp()
    }
    
    tryNextIp()
  }
}

module.exports = config

