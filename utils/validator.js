// 表单验证工具

/**
 * 验证手机号
 */
function validatePhone(phone) {
  const reg = /^1[3-9]\d{9}$/
  return reg.test(phone)
}

/**
 * 验证邮箱
 */
function validateEmail(email) {
  const reg = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return reg.test(email)
}

/**
 * 验证必填
 */
function validateRequired(value, message = '此项为必填项') {
  if (!value || (typeof value === 'string' && !value.trim())) {
    return message
  }
  return ''
}

/**
 * 验证数字
 */
function validateNumber(value, message = '请输入有效数字') {
  if (isNaN(value) || value === '') {
    return message
  }
  return ''
}

/**
 * 验证正整数
 */
function validatePositiveInteger(value, message = '请输入正整数') {
  const num = Number(value)
  if (isNaN(num) || num <= 0 || !Number.isInteger(num)) {
    return message
  }
  return ''
}

module.exports = {
  validatePhone,
  validateEmail,
  validateRequired,
  validateNumber,
  validatePositiveInteger
}

