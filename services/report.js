// 报表相关 API
const request = require('../utils/request')

/**
 * 生成报表
 */
function generateReport(data) {
  return request.post('/reports/tasks/generate/', data)
}

/**
 * 获取报表任务列表
 */
function getReportTasks(params = {}) {
  return request.get('/reports/tasks/', params)
}

module.exports = {
  generateReport,
  getReportTasks
}

