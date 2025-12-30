// 通知相关 API
const request = require('../utils/request')

/**
 * 获取消息列表
 */
function getMessages(params = {}) {
  return request.get('/notifications/messages/', params)
}

/**
 * 发送消息
 */
function sendMessage(data) {
  return request.post('/notifications/messages/send/', data)
}

module.exports = {
  getMessages,
  sendMessage
}

