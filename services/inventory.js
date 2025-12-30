// 库存相关 API
const request = require('../utils/request')

/**
 * 获取入库记录列表
 */
function getEntryList(params = {}) {
  return request.get('/inventory/entries/', params)
}

/**
 * 创建入库记录
 */
function createEntry(data) {
  return request.post('/inventory/entries/', data)
}

/**
 * 更新入库记录
 */
function updateEntry(id, data) {
  return request.put(`/inventory/entries/${id}/`, data)
}

/**
 * 删除入库记录
 */
function deleteEntry(id) {
  return request.del(`/inventory/entries/${id}/`)
}

/**
 * 获取出库记录列表
 */
function getOutList(params = {}) {
  return request.get('/inventory/outs/', params)
}

/**
 * 创建出库记录
 */
function createOut(data) {
  return request.post('/inventory/outs/', data)
}

/**
 * 获取库存余额列表
 */
function getBalanceList(params = {}) {
  return request.get('/inventory/balances/', params)
}

/**
 * 获取库存不足预警
 */
function getLowStock() {
  return request.get('/inventory/balances/low_stock/')
}

/**
 * 获取库存汇总统计
 */
function getStockSummary() {
  return request.get('/inventory/balances/summary/')
}

/**
 * 获取物资列表
 */
function getMaterialList(params = {}) {
  return request.get('/inventory/materials/', params)
}

module.exports = {
  getEntryList,
  createEntry,
  updateEntry,
  deleteEntry,
  getOutList,
  createOut,
  getBalanceList,
  getLowStock,
  getStockSummary,
  getMaterialList
}

