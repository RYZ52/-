// 常量定义
module.exports = {
  // 用户角色
  USER_ROLE: {
    USER: 'user',
    ADMIN: 'admin'
  },
  
  // 入库状态
  ENTRY_STATUS: {
    DRAFT: 'draft',
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected'
  },
  
  // 出库状态
  OUT_STATUS: {
    PENDING: 'pending',
    APPROVED: 'approved',
    COMPLETED: 'completed'
  },
  
  // 盘点状态
  CHECK_STATUS: {
    DRAFT: 'draft',
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected'
  },
  
  // 存储键名
  STORAGE_KEYS: {
    TOKEN: 'token',
    USER_INFO: 'userInfo',
    REFRESH_TOKEN: 'refreshToken'
  },
  
  // 分页
  PAGE_SIZE: 20
}

