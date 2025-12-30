// 盘点相关 API
const request = require('../utils/request')

/**
 * 获取盘点单列表
 */
function getCheckList(params = {}) {
  return request.get('/stockcheck/checks/', params)
}

/**
 * 创建盘点单
 */
function createCheck(data) {
  return request.post('/stockcheck/checks/', data)
}

/**
 * 获取盘点单详情
 */
function getCheckDetail(id) {
  return request.get(`/stockcheck/checks/${id}/`)
}

/**
 * 提交盘点单
 */
function submitCheck(id) {
  return request.post(`/stockcheck/checks/${id}/submit/`)
}

/**
 * 审核盘点单
 */
function approveCheck(id) {
  return request.post(`/stockcheck/checks/${id}/approve/`)
}

module.exports = {
  getCheckList,
  createCheck,
  getCheckDetail,
  submitCheck,
  approveCheck
}

