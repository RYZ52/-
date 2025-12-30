// 认证相关 API
const request = require('../utils/request')

/**
 * 微信登录
 */
function wechatLogin(openid, nickname, avatarUrl) {
  return request.post('/accounts/wechat-login/', {
    openid,
    nickname,
    avatar_url: avatarUrl
  })
}

/**
 * 账号密码登录
 */
function passwordLogin(username, password) {
  return request.post('/accounts/login/', {
    username,
    password
  })
}

/**
 * 刷新 Token
 */
function refreshToken(refreshToken) {
  return request.post('/accounts/refresh/', {
    refresh: refreshToken
  })
}

/**
 * 获取用户信息
 */
function getUserInfo() {
  return request.get('/accounts/users/me/')
}

module.exports = {
  wechatLogin,
  passwordLogin,
  refreshToken,
  getUserInfo
}

