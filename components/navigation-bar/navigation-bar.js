// navigation-bar 组件
Component({
  properties: {
    title: {
      type: String,
      value: ''
    },
    showBack: {
      type: Boolean,
      value: true
    },
    color: {
      type: String,
      value: '#000000'
    },
    background: {
      type: String,
      value: '#ffffff'
    }
  },

  data: {
    statusBarHeight: 0,
    navHeight: 44 // 默认导航栏高度（不含状态栏）
  },

  lifetimes: {
    attached() {
      const systemInfo = wx.getSystemInfoSync()
      const statusBarHeight = systemInfo.statusBarHeight || 0
      const navBarBaseHeight = 44

      this.setData({
        statusBarHeight: statusBarHeight,
        navHeight: statusBarHeight + navBarBaseHeight
      })
    }
  },

  methods: {
    back() {
      const pages = getCurrentPages()
      if (pages.length > 1) {
        wx.navigateBack({
          delta: 1
        })
      } else {
        wx.switchTab({
          url: '/pages/home/home'
        })
      }
    }
  }
})

