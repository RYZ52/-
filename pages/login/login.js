// 登录页面
const authService = require('../../services/auth')
const auth = require('../../utils/auth')
const store = require('../../store/index')

Page({
  data: {
    activeTab: 'wechat', // wechat | account
    username: '',
    password: '',
    loading: false
  },

  onLoad() {
    // 如果已登录，跳转到首页
    if (auth.isLoggedIn()) {
      wx.switchTab({
        url: '/pages/home/home'
      })
    }
  },

  // 切换登录方式
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({
      activeTab: tab
    })
  },

  // 微信登录
  async handleWechatLogin() {
    this.setData({ loading: true })
    try {
      // 1. 先获取登录 code
      const loginRes = await wx.login()
      if (!loginRes.code) {
        throw new Error('获取登录凭证失败，请重试')
      }
      const code = loginRes.code
      
      // 2. 获取用户信息，优化授权提示
      let userInfo = null
      try {
        const userInfoRes = await wx.getUserProfile({
          desc: '用于快速登录和完善个人资料，我们会严格保护您的隐私'
        })
        userInfo = userInfoRes.userInfo
      } catch (err) {
        // 如果用户拒绝授权，显示更友好的提示
        console.log('用户未授权:', err)
        
        // 弹出模态框说明授权的重要性
        await new Promise((resolve, reject) => {
          wx.showModal({
            title: '授权提示',
            content: '微信授权后可以获得更好的体验，包括：\n1. 快速安全的登录\n2. 自动同步您的微信信息\n3. 个性化的使用体验\n\n如果您暂时不想授权，仍可以继续使用，但部分功能可能受限。',
            confirmText: '重新授权',
            cancelText: '继续使用',
            success: (res) => {
              if (res.confirm) {
                // 用户选择重新授权，重新调用getUserProfile
                resolve(true)
              } else {
                // 用户选择继续使用，使用默认信息
                resolve(false)
              }
            },
            fail: reject
          })
        })
        
        // 如果用户选择继续使用，使用默认信息
        userInfo = {
          nickName: '微信用户',
          avatarUrl: ''
        }
      }
      
      // 3. 调用后端登录接口
      const loginResult = await authService.wechatLogin(
        code, // 后端通过 code 换取 openid
        userInfo.nickName || '微信用户',
        userInfo.avatarUrl || ''
      )
      
      // 4. 保存登录信息
      auth.setToken(loginResult.access)
      auth.setUserInfo(loginResult.user)
      store.setUserInfo(loginResult.user)
      
      // 5. 登录成功提示
      wx.showToast({
        title: '登录成功',
        icon: 'success',
        duration: 1500
      })
      
      // 延迟跳转到首页
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/home/home'
        })
      }, 1500)
    } catch (error) {
      console.error('微信登录失败:', error)

      const errMsg = (error && error.errMsg) || error.message || ''
      
      // 分类处理不同类型的错误
      if (errMsg.indexOf('timeout') !== -1 || errMsg.indexOf('request:fail') !== -1) {
        // 网络连接错误
        wx.showModal({
          title: '网络连接异常',
          content: '当前无法连接到后台服务。\n\n可能的原因：\n1. 电脑未启动后端服务\n2. 手机与电脑不在同一局域网\n3. IP地址配置错误\n\n是否先进入体验模式？',
          confirmText: '进入体验',
          cancelText: '取消',
          success: (res) => {
            if (res.confirm) {
              // 体验模式：本地构造一个临时用户
              const mockUser = {
                id: 0,
                username: '体验用户',
                role: 'user',
                organization: null,
                warehouses: [],
              }
              auth.setToken('mock-token')
              auth.setUserInfo(mockUser)
              store.setUserInfo(mockUser)

              wx.showToast({
                title: '已进入体验模式',
                icon: 'none'
              })

              setTimeout(() => {
                wx.switchTab({
                  url: '/pages/home/home'
                })
              }, 1000)
            } else {
              wx.showToast({
                title: '请检查网络连接和服务状态',
                icon: 'none'
              })
            }
          }
        })
      } else if (errMsg.indexOf('getUserProfile') !== -1) {
        // 用户拒绝授权
        wx.showToast({
          title: '您已拒绝授权，部分功能可能受限',
          icon: 'none',
          duration: 2000
        })
      } else {
        // 其他错误
        wx.showToast({
          title: error.message || '登录失败，请重试',
          icon: 'none',
          duration: 2000
        })
      }
    } finally {
      this.setData({ loading: false })
    }
  },

  // 账号密码登录
  async handlePasswordLogin() {
    const { username, password } = this.data
    
    if (!username || !password) {
      wx.showToast({
        title: '请输入账号和密码',
        icon: 'none'
      })
      return
    }
    
    this.setData({ loading: true })
    try {
      const res = await authService.passwordLogin(username, password)
      
      // 保存登录信息
      auth.setToken(res.access)
      auth.setUserInfo(res.user)
      store.setUserInfo(res.user)
      
      wx.showToast({
        title: '登录成功',
        icon: 'success'
      })
      
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/home/home'
        })
      }, 1500)
    } catch (error) {
      console.error('登录失败:', error)
      const errMsg = (error && error.errMsg) || error.message || ''
      if (errMsg.indexOf('timeout') !== -1 || errMsg.indexOf('request:fail') !== -1) {
        wx.showModal({
          title: '登录超时',
          content: '当前无法连接后台服务。是否先进入体验模式？',
          confirmText: '进入体验',
          cancelText: '取消',
          success: (res) => {
            if (res.confirm) {
              const mockUser = {
                id: 0,
                username: '体验用户',
                role: 'user',
                organization: null,
                warehouses: [],
              }
              auth.setToken('mock-token')
              auth.setUserInfo(mockUser)
              store.setUserInfo(mockUser)

              wx.showToast({
                title: '已进入体验模式',
                icon: 'none'
              })

              setTimeout(() => {
                wx.switchTab({
                  url: '/pages/home/home'
                })
              }, 1000)
            } else {
              wx.showToast({
                title: '请检查后端服务和网络连接',
                icon: 'none'
              })
            }
          }
        })
      } else {
        wx.showToast({
          title: error.message || '登录失败',
          icon: 'none'
        })
      }
    } finally {
      this.setData({ loading: false })
    }
  },

  // 输入账号
  onUsernameInput(e) {
    this.setData({
      username: e.detail.value
    })
  },

  // 输入密码
  onPasswordInput(e) {
    this.setData({
      password: e.detail.value
    })
  }
})

