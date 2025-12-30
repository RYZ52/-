// 网络请求封装
const config = require('../config/env')
const constants = require('../config/constants')
const auth = require('./auth')

/**
 * 根据HTTP状态码获取错误信息
 */
function getErrorMessageByStatusCode(statusCode) {
  const errorMap = {
    400: '请求参数错误',
    401: '登录已过期，请重新登录',
    403: '无权限访问该资源',
    404: '请求的资源不存在',
    405: '请求方法不支持',
    406: '请求格式不支持',
    408: '请求超时',
    409: '请求冲突',
    429: '请求过于频繁，请稍后重试',
    500: '服务器内部错误',
    501: '服务器不支持该功能',
    502: '网关错误',
    503: '服务器维护中，请稍后重试',
    504: '网关超时'
  }
  return errorMap[statusCode] || '请求失败'
}

/**
 * 获取网络错误信息
 */
function getNetworkErrorMessage(err) {
  if (!err || !err.errMsg) {
    return '网络错误，请检查网络连接'
  }
  
  const errMsg = err.errMsg.toLowerCase()
  
  if (errMsg.indexOf('timeout') !== -1) {
    return '连接超时，请确认：\n1. 后端已启动\n2. 手机和电脑在同一WiFi\n3. 配置的IP地址正确'
  } else if (errMsg.indexOf('network') !== -1) {
    return '网络连接异常，请检查网络设置'
  } else if (errMsg.indexOf('request:fail') !== -1) {
    return '请求失败，请稍后重试'
  } else if (errMsg.indexOf('ssl') !== -1) {
    return 'SSL证书验证失败'
  } else {
    return '网络错误，请检查网络连接'
  }
}

/**
 * 记录错误日志
 */
function logError(options, err) {
  if (!config.DEBUG) return
  
  console.error('=== 请求错误日志 ===')
  console.error('请求URL:', config.API_BASE_URL + options.url)
  console.error('请求方法:', options.method || 'GET')
  console.error('请求参数:', options.data)
  
  // 显示完整错误信息
  console.error('错误信息:', err)
  
  // 如果是服务器响应错误，显示响应数据
  if (err.statusCode && err.data) {
    console.error('响应状态码:', err.statusCode)
    console.error('响应数据:', JSON.stringify(err.data, null, 2))
  }
  
  console.error('==================')
}

/**
 * 请求封装 - 支持重试机制
 */
function request(options) {
  const maxRetries = options.maxRetries || 0 // 默认不重试
  let retryCount = 0
  
  // 递归重试函数
  function makeRequest() {
    // 先异步获取token
    return new Promise((resolve, reject) => {
      auth.getTokenAsync().then(token => {
        wx.request({
          url: config.API_BASE_URL + options.url,
          method: options.method || 'GET',
          data: options.data || {},
          header: {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : '',
            ...options.header
          },
          timeout: options.timeout || config.TIMEOUT,
          success: (res) => {
            // 只有2xx状态码视为成功
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(res.data)
            } else if (res.statusCode === 401) {
              // Token过期或无效，清除登录信息
              auth.clearAuth()
              wx.showToast({
                title: getErrorMessageByStatusCode(401),
                icon: 'none'
              })
              setTimeout(() => {
                wx.reLaunch({
                  url: '/pages/login/login'
                })
              }, 1500)
              reject(res)
            } else {
              // 其他4xx和5xx状态码都视为错误
              const errorMsg = res.data?.message || res.data?.detail || getErrorMessageByStatusCode(res.statusCode)
              
              // 显示错误信息
              if (!options.silent) {
                wx.showToast({
                  title: errorMsg,
                  icon: 'none'
                })
              }
              
              logError(options, res)
              reject(res)
            }
          },
          fail: (err) => {
            // 处理网络错误
            const errorMsg = getNetworkErrorMessage(err)
            
            // 判断是否需要重试
            if (retryCount < maxRetries && 
                (err.errMsg.indexOf('timeout') !== -1 || err.errMsg.indexOf('request:fail') !== -1)) {
              retryCount++
              console.log(`请求重试 (${retryCount}/${maxRetries}): ${options.url}`)
              // 指数退避策略，避免频繁重试
              const delay = Math.pow(2, retryCount) * 500
              setTimeout(() => {
                makeRequest().then(resolve).catch(reject)
              }, delay)
            } else {
              // 显示错误信息
              if (!options.silent) {
                wx.showToast({
                  title: errorMsg,
                  icon: 'none',
                  duration: 3000
                })
              }
              
              logError(options, err)
              reject(err)
            }
          }
        })
      }).catch(err => {
        // 处理获取token的错误
        console.error('获取token失败:', err)
        // 即使获取token失败，仍然尝试发送请求（可能是公开接口）
        wx.request({
          url: config.API_BASE_URL + options.url,
          method: options.method || 'GET',
          data: options.data || {},
          header: {
            'Content-Type': 'application/json',
            ...options.header
          },
          timeout: options.timeout || config.TIMEOUT,
          success: (res) => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(res.data)
            } else {
              reject(res)
            }
          },
          fail: (wxErr) => {
            reject(wxErr)
          }
        })
      })
    })
  }
  
  return makeRequest()
}

/**
 * GET 请求
 */
function get(url, data, options = {}) {
  return request({
    url,
    method: 'GET',
    data,
    ...options
  })
}

/**
 * POST 请求
 */
function post(url, data, options = {}) {
  return request({
    url,
    method: 'POST',
    data,
    ...options
  })
}

/**
 * PUT 请求
 */
function put(url, data, options = {}) {
  return request({
    url,
    method: 'PUT',
    data,
    ...options
  })
}

/**
 * DELETE 请求
 */
function del(url, data, options = {}) {
  return request({
    url,
    method: 'DELETE',
    data,
    ...options
  })
}

/**
 * 文件上传
 */
function uploadFile(url, filePath, formData = {}, options = {}) {
  return new Promise((resolve, reject) => {
    const token = auth.getToken()
    
    // 显示上传进度提示
    if (!options.silent) {
      wx.showLoading({
        title: '上传中...',
        mask: true
      })
    }
    
    wx.uploadFile({
      url: config.API_BASE_URL + url,
      filePath: filePath,
      name: options.name || 'file',
      formData: formData,
      header: {
        'Authorization': token ? `Bearer ${token}` : '',
        ...options.header
      },
      timeout: options.timeout || config.TIMEOUT,
      success: (res) => {
        wx.hideLoading()
        
        try {
          const data = JSON.parse(res.data)
          
          // 检查HTTP状态码
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(data)
          } else if (res.statusCode === 401) {
            // Token 过期
            auth.clearAuth()
            wx.showToast({
              title: getErrorMessageByStatusCode(401),
              icon: 'none'
            })
            setTimeout(() => {
              wx.reLaunch({
                url: '/pages/login/login'
              })
            }, 1500)
            reject(res)
          } else {
            // 显示错误信息
            const errorMsg = data?.message || getErrorMessageByStatusCode(res.statusCode) || '文件上传失败'
            if (!options.silent) {
              wx.showToast({
                title: errorMsg,
                icon: 'none'
              })
            }
            logError({ url, method: 'POST' }, res)
            reject(res)
          }
        } catch (e) {
          wx.hideLoading()
          if (!options.silent) {
            wx.showToast({
              title: '文件上传失败，返回格式错误',
              icon: 'none'
            })
          }
          logError({ url, method: 'POST' }, e)
          reject(e)
        }
      },
      fail: (err) => {
        wx.hideLoading()
        
        // 显示错误信息
        const errorMsg = getNetworkErrorMessage(err)
        if (!options.silent) {
          wx.showToast({
            title: errorMsg,
            icon: 'none',
            duration: 3000
          })
        }
        
        logError({ url, method: 'POST' }, err)
        reject(err)
      }
    })
  })
}

module.exports = {
  request,
  get,
  post,
  put,
  del,
  uploadFile
}

