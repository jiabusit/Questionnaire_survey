# 满意度调研系统开发规范

## 1. 项目结构

### 1.1 后端结构
```
backend/
├── satisfaction_survey_project/
│   ├── core/                 # 核心应用
│   │   ├── migrations/       # 数据库迁移文件
│   │   ├── scripts/          # 脚本文件
│   │   ├── __init__.py
│   │   ├── admin.py          # 后台管理配置
│   │   ├── apps.py           # 应用配置
│   │   ├── authentication.py # JWT认证
│   │   ├── middleware.py     # 中间件
│   │   ├── models.py         # 数据模型
│   │   ├── serializers.py    # 序列化器
│   │   ├── tests.py          # 测试文件
│   │   ├── urls.py           # 路由配置
│   │   └── views.py          # 视图
│   ├── satisfaction_survey_project/
│   │   ├── __init__.py
│   │   ├── asgi.py
│   │   ├── settings.py       # 项目设置
│   │   ├── urls.py           # 项目路由
│   │   └── wsgi.py
│   ├── db.sqlite3
│   └── manage.py
├── .env.example
└── requirements.txt
```

### 1.2 前端结构
```
frontend/
├── public/                   # 静态资源
├── src/
│   ├── components/           # 组件
│   │   ├── dnd/              # 拖拽相关组件
│   │   ├── questions/        # 问题类型组件
│   │   └── TemplatePreview.js # 模板预览组件
│   ├── pages/                # 页面
│   │   ├── AdminPage.js      # 系统管理页面
│   │   ├── FillSurveyPage.js # 问卷填写页面
│   │   ├── InterviewerPage.js # 外呼调研页面
│   │   ├── LoginPage.js      # 登录页面
│   │   ├── OwnerTaskManagementPage.js # 业主与任务管理页面
│   │   ├── QuestionTemplatePage.js # 问题模板页面
│   │   ├── SurveyManagementPage.js # 问卷管理页面
│   │   └── ThankYouPage.js   # 感谢页面
│   ├── App.css
│   ├── App.js                # 应用入口
│   ├── api.js                # API配置
│   └── index.js              # 主入口
├── .env.example
├── package.json
└── README.md
```

## 2. 代码规范

### 2.1 后端规范
- **Python 版本**: 3.9+
- **代码风格**: 遵循 PEP 8 规范
  - 缩进: 4 个空格
  - 行长度: 不超过 79 字符
  - 命名规范:
    - 类名: `CamelCase`
    - 函数名: `snake_case`
    - 变量名: `snake_case`
    - 常量: `UPPER_CASE`
- **导入顺序**: 标准库 → 第三方库 → 本地库
- **注释**: 关键代码必须有注释，函数必须有文档字符串
- **错误处理**: 必须有适当的错误处理和日志记录

### 2.2 前端规范
- **JavaScript 版本**: ES6+
- **代码风格**: 遵循 ESLint 规范
  - 缩进: 2 个空格
  - 行长度: 不超过 100 字符
  - 命名规范:
    - 组件名: `PascalCase`
    - 函数名: `camelCase`
    - 变量名: `camelCase`
    - 常量: `UPPER_CASE`
- **导入顺序**: 第三方库 → 本地组件/工具
- **注释**: 复杂逻辑必须有注释
- **错误处理**: 必须处理 API 请求错误和用户操作错误

## 3. 系统架构

### 3.1 技术栈
- **后端**: Django 3.2+, Django REST Framework, JWT
- **前端**: React 18+, Ant Design 5+, axios
- **数据库**: SQLite (开发环境), PostgreSQL (生产环境)
- **认证**: JWT (JSON Web Token)

### 3.2 核心流程

#### 3.2.1 用户认证流程
1. 用户在前端登录页面输入用户名和密码
2. 前端发送 POST 请求到 `/api/users/login/`
3. 后端验证用户凭据，生成 JWT token
4. 前端存储 token 到 localStorage
5. 后续请求通过请求拦截器添加 Authorization 头

#### 3.2.2 问卷创建流程
1. 管理员/经理创建问卷模板（包含问题）
2. 基于模板创建问卷（模板的快照）
3. 创建调研任务，选择问卷和业主
4. 任务分配给客服

#### 3.2.3 外呼调研流程
1. 客服选择任务，查看业主列表
2. 点击开始外呼，记录通话结果
3. 如果接通，填写问卷答案
4. 提交问卷，更新任务状态

#### 3.2.4 数据查看流程
1. 管理员/经理可以查看所有任务和答题详情
2. 客服只能查看分配给自己的任务和业主
3. 支持导出答题详情为 Excel

## 4. 权限控制

### 4.1 角色定义
- **admin**: 系统管理员，拥有所有权限
- **manager**: 运营经理，可管理问卷、模板、任务和业主
- **customer_service**: 客服，只能进行外呼调研和查看分配给自己的任务

### 4.2 权限矩阵
| 功能 | admin | manager | customer_service |
|------|-------|---------|------------------|
| 系统管理 | ✅ | ❌ | ❌ |
| 用户管理 | ✅ | ❌ | ❌ |
| 问卷模板管理 | ✅ | ✅ | ❌ |
| 问卷管理 | ✅ | ✅ | ❌ |
| 业主管理 | ✅ | ✅ | ✅ (仅限自己的) |
| 任务管理 | ✅ | ✅ | ✅ (仅限自己的) |
| 外呼调研 | ✅ | ✅ | ✅ |
| 答题详情查看 | ✅ | ✅ | ✅ (仅限自己的) |
| 数据导出 | ✅ | ✅ | ❌ |

## 5. API 设计规范

### 5.1 基础结构
- **API 根路径**: `/api/`
- **认证**: JWT token 通过 Authorization 头传递
- **响应格式**:
  - 成功: `{ "data": {...}, "message": "成功" }`
  - 失败: `{ "error": "错误信息" }`

### 5.2 主要 API 端点
| 端点 | 方法 | 功能 | 权限 |
|------|------|------|------|
| `/api/users/login/` | POST | 用户登录 | 无 |
| `/api/users/` | GET | 获取用户列表 | admin |
| `/api/users/` | POST | 创建用户 | admin |
| `/api/owners/` | GET | 获取业主列表 | 所有角色 (过滤) |
| `/api/owners/` | POST | 创建业主 | manager, customer_service |
| `/api/owners/bulk_import/` | POST | 批量导入业主 | manager |
| `/api/questiontemplates/` | GET | 获取问卷模板列表 | admin, manager |
| `/api/questiontemplates/` | POST | 创建问卷模板 | admin, manager |
| `/api/surveys/` | GET | 获取问卷列表 | admin, manager |
| `/api/surveys/create_from_template/` | POST | 从模板创建问卷 | admin, manager |
| `/api/surveytasks/` | GET | 获取任务列表 | 所有角色 (过滤) |
| `/api/surveytasks/` | POST | 创建任务 | admin, manager |
| `/api/surveytasks/{id}/statistics/` | GET | 获取任务统计 | 所有角色 |
| `/api/surveytasks/{id}/export/` | GET | 导出任务结果 | admin, manager |
| `/api/surveyinvitations/{id}/survey_questions/` | GET | 获取问卷题目 | 所有角色 |
| `/api/surveyinvitations/{id}/submit/` | POST | 提交问卷答案 | customer_service |
| `/api/surveyresponses/` | GET | 获取答题详情 | 所有角色 (过滤) |
| `/api/logs/` | GET | 获取系统日志 | admin |
| `/api/systemsettings/` | GET | 获取系统设置 | 所有角色 |
| `/api/systemsettings/` | POST | 更新系统设置 | admin |

## 6. 数据库设计

### 6.1 核心模型
- **User**: 用户模型，扩展自 AbstractUser，添加 role 字段
- **Owner**: 业主信息，包含姓名、电话、房号等
- **QuestionTemplate**: 问卷模板，包含多个问题
- **TemplateQuestion**: 模板中的问题，支持多种类型
- **Survey**: 问卷，模板的快照
- **SurveyQuestion**: 问卷中的问题
- **SurveyTask**: 调研任务，关联问卷和业主
- **SurveyInvitation**: 调研邀请，关联任务、问卷和业主
- **SurveyResponse**: 问卷回答，存储每道题的答案
- **SystemLog**: 系统日志，记录操作
- **SystemSettings**: 系统设置

### 6.2 关键关系
- 一个问卷模板可以创建多个问卷
- 一个问卷可以被多个任务使用
- 一个任务可以包含多个业主（通过 SurveyInvitation）
- 一个业主可以被多个任务邀请（不同问卷）
- 一个邀请可以有多个回答（每道题一个）

## 7. 开发流程

### 7.1 环境搭建
1. 克隆仓库
2. 后端环境:
   - 安装依赖: `pip install -r requirements.txt`
   - 数据库迁移: `python manage.py migrate`
   - 创建超级用户: `python manage.py createsuperuser`
   - 启动服务: `python manage.py runserver`

3. 前端环境:
   - 安装依赖: `npm install`
   - 启动服务: `npm start`

### 7.2 代码提交规范
- **提交消息格式**: `[类型] 描述`
  - 类型: feat (新功能), fix (修复), docs (文档), style (样式), refactor (重构), test (测试), chore (构建)
  - 示例: `[feat] 添加业主导入功能`

- **分支管理**:
  - `main`: 主分支，稳定版本
  - `develop`: 开发分支
  - `feature/xxx`: 功能分支
  - `bugfix/xxx`: 修复分支

### 7.3 测试规范
- 后端: 使用 Django 测试框架
- 前端: 使用 Jest 和 React Testing Library
- 代码覆盖率目标: ≥ 80%

## 8. 部署规范

### 8.1 开发环境
- 后端: `python manage.py runserver`
- 前端: `npm start`

### 8.2 生产环境
- 后端: 使用 Gunicorn + Nginx
- 前端: 构建静态文件，部署到 Nginx
- 数据库: PostgreSQL
- 环境变量: 使用 .env 文件管理

## 9. 监控与维护

### 9.1 日志管理
- 后端: 使用 Django 日志系统
- 前端: 使用控制台日志和错误监控

### 9.2 常见问题排查
- **认证失败**: 检查 JWT token 是否有效
- **API 请求失败**: 检查网络连接和后端服务状态
- **权限错误**: 检查用户角色和权限设置
- **数据不一致**: 检查数据库事务和外键约束

## 10. 后续开发计划

1. **功能增强**:
   - 添加更多问卷问题类型
   - 实现更丰富的数据分析和报表功能
   - 支持更多导出格式
   - 添加短信和邮件通知功能

2. **性能优化**:
   - 数据库查询优化
   - 前端渲染优化
   - API 响应时间优化

3. **安全增强**:
   - 加强密码策略
   - 添加 API 访问频率限制
   - 实现 HTTPS

4. **用户体验**:
   - 响应式设计，支持移动端
   - 优化表单验证和错误提示
   - 添加更多交互反馈

---

本规范文档将根据项目发展不断更新和完善。