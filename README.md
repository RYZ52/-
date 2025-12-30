# 仓库登记微信小程序

仓库登记微信小程序，支持物资入库、出库、库存盘点、查询等功能。

## 项目结构

```
miniprogram-1/
├── app.js                 # 小程序入口
├── app.json              # 小程序配置
├── app.wxss              # 全局样式
├── config/               # 配置文件
│   ├── env.js           # 环境配置（API地址等）
│   └── constants.js     # 常量定义
├── utils/                # 工具函数
│   ├── request.js       # 网络请求封装
│   ├── auth.js          # 认证工具
│   ├── validator.js     # 表单验证
│   └── formatter.js     # 格式化工具
├── services/             # API服务层
│   ├── auth.js          # 认证相关API
│   ├── inventory.js     # 库存相关API
│   ├── stockcheck.js    # 盘点相关API
│   ├── report.js        # 报表相关API
│   └── notify.js        # 通知相关API
├── store/                # 全局状态管理
│   └── index.js
├── components/           # 公共组件
│   └── navigation-bar/  # 导航栏组件
├── pages/                # 页面
│   ├── login/           # 登录页
│   ├── home/            # 首页/工作台
│   ├── stock-in/        # 入库登记
│   ├── stock-out/       # 出库登记
│   ├── inventory-check/ # 库存盘点
│   ├── stock-query/     # 库存查询
│   ├── record-manage/   # 记录管理
│   └── profile/         # 个人中心
└── static/              # 静态资源
    └── images/          # 图片资源
```

## 功能说明

### 1. 用户登录
- 支持微信快捷登录
- 支持账号密码登录
- 自动保存登录状态

### 2. 首页/工作台
- 库存总览统计
- 库存预警提示
- 核心功能入口
- 今日动态展示

### 3. 物资入库
- 物资信息登记
- 附件上传
- 表单验证

### 4. 物资出库
- 关联入库记录
- 出库信息登记

### 5. 库存盘点
- 盘点单创建
- 盘盈盘亏计算

### 6. 库存查询
- 多条件搜索
- 库存列表展示

### 7. 记录管理
- 入库/出库记录查看
- 记录筛选

### 8. 个人中心
- 用户信息展示
- 设置功能
- 退出登录

## 配置说明

### API地址配置
在 `config/env.js` 中配置后端API地址：
```javascript
API_BASE_URL: 'http://127.0.0.1:8000/api'
```

### 关闭Skyline模式
已在 `project.config.json` 和 `app.json` 中配置关闭Skyline模式：
- `project.config.json`: `"enhance": false`, `"skylineRenderEnable": false`
- `app.json`: 添加了 `rendererOptions` 配置

## 开发说明

### 1. 安装依赖
小程序使用原生框架，无需安装npm包。

### 2. 配置后端地址
确保后端服务运行在 `http://127.0.0.1:8000`，或修改 `config/env.js` 中的 `API_BASE_URL`。

### 3. 编译运行
使用微信开发者工具打开项目，点击编译运行。

## 接口说明

所有接口调用通过 `services/` 目录下的服务层文件，统一使用 `utils/request.js` 进行网络请求。

### 认证接口
- `POST /api/accounts/login/` - 账号密码登录
- `POST /api/accounts/wechat-login/` - 微信登录

### 库存接口
- `GET /api/inventory/entries/` - 获取入库记录
- `POST /api/inventory/entries/` - 创建入库记录
- `GET /api/inventory/outs/` - 获取出库记录
- `POST /api/inventory/outs/` - 创建出库记录
- `GET /api/inventory/balances/` - 获取库存余额
- `GET /api/inventory/balances/summary/` - 获取库存汇总

### 盘点接口
- `GET /api/stockcheck/checks/` - 获取盘点单列表
- `POST /api/stockcheck/checks/` - 创建盘点单

详细接口文档请参考后端项目的 Swagger 文档：http://127.0.0.1:8000/api/docs/

## 注意事项

1. **网络请求**：所有接口请求会自动携带Token（如果已登录）
2. **错误处理**：网络错误会自动提示，Token过期会自动跳转登录页
3. **数据缓存**：用户信息和Token会保存在本地存储
4. **权限控制**：根据用户角色（普通用户/管理员）显示不同功能

## 测试

1. 确保后端服务已启动（http://127.0.0.1:8000）
2. 在微信开发者工具中打开项目
3. 点击编译运行
4. 测试登录功能
5. 测试各个页面的功能

## 后续优化

- [ ] 完善盘点功能
- [ ] 添加数据统计图表
- [ ] 优化UI交互
- [ ] 添加离线缓存
- [ ] 完善错误处理

