# 满意度调研系统开发文档

## 1. 系统架构

### 1.1 技术栈
- **后端**: Django 3.2+, Django REST Framework, JWT 认证
- **前端**: React 18+, Ant Design 5+, axios
- **数据库**: SQLite (开发环境), PostgreSQL (生产环境)
- **认证**: JWT (JSON Web Token)

### 1.2 系统架构图
```
┌───────────────────────────────────────────────────────────────────────┐
│                           前端应用                               │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │  React 组件                                                  │ │
│ │  ├── 登录页面 (LoginPage)                                    │ │
│ │  ├── 问卷管理页面 (SurveyManagementPage)                     │ │
│ │  ├── 问题模板页面 (QuestionTemplatePage)                    │ │
│ │  ├── 业主与任务管理页面 (OwnerTaskManagementPage)           │ │
│ │  ├── 外呼调研页面 (InterviewerPage)                         │ │
│ │  └── 系统管理页面 (AdminPage)                               │ │
│ └─────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────────┐
│                           API 层                                  │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │  Django REST Framework                                       │ │
│ │  ├── 用户管理 API (/api/users/)                              │ │
│ │  ├── 业主管理 API (/api/owners/)                            │ │
│ │  ├── 问卷模板 API (/api/questiontemplates/)                 │ │
│ │  ├── 问卷管理 API (/api/surveys/)                          │ │
│ │  ├── 任务管理 API (/api/surveytasks/)                     │ │
│ │  ├── 邀请管理 API (/api/surveyinvitations/)                │ │
│ │  ├── 回答管理 API (/api/surveyresponses/)                 │ │
│ │  ├── 系统日志 API (/api/logs/)                           │ │
│ │  └── 系统设置 API (/api/systemsettings/)                 │ │
│ └─────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────────┐
│                         业务逻辑层                                 │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │  Django 视图和服务                                          │ │
│ │  ├── 用户管理 (UserViewSet)                                 │ │
│ │  ├── 业主管理 (OwnerViewSet)                               │ │
│ │  ├── 问卷模板管理 (QuestionTemplateViewSet)                │ │
│ │  ├── 问卷管理 (SurveyViewSet)                              │ │
│ │  ├── 任务管理 (SurveyTaskViewSet)                         │ │
│ │  ├── 邀请管理 (SurveyInvitationViewSet)                    │ │
│ │  ├── 回答管理 (SurveyResponseViewSet)                     │ │
│ │  ├── 系统日志管理 (SystemLogViewSet)                      │ │
│ │  └── 系统设置管理 (SystemSettingsViewSet)                 │ │
│ └─────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────────────┐
│                           数据层                                  │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │  Django ORM                                                  │ │
│ │  ├── User (用户)                                            │ │
│ │  ├── Owner (业主)                                           │ │
│ │  ├── QuestionTemplate (问卷模板)                            │ │
│ │  ├── TemplateQuestion (模板问题)                           │ │
│ │  ├── Survey (问卷)                                          │ │
│ │  ├── SurveyQuestion (问卷问题)                              │ │
│ │  ├── SurveyTask (调研任务)                                  │ │
│ │  ├── SurveyInvitation (调研邀请)                           │ │
│ │  ├── SurveyResponse (问卷回答)                              │ │
│ │  ├── SystemLog (系统日志)                                   │ │
│ │  └── SystemSettings (系统设置)                              │ │
│ └─────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────┘
```

## 2. 数据库设计

### 2.1 核心数据模型

#### User 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 用户ID |
| username | String | 用户名 |
| password | String | 密码 (加密存储) |
| email | String | 邮箱 |
| role | String | 用户角色 (admin/manager/customer_service) |
| created_at | DateTime | 创建时间 |
| updated_at | DateTime | 更新时间 |

#### Owner 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 业主ID |
| name | String | 姓名 |
| phone | String | 电话 (唯一) |
| project | String | 所属项目 |
| identity | String | 身份 |
| room_number_alias | String | 房号简称 |
| tags | String | 业主标签 |
| created_by | ForeignKey(User) | 创建者 |
| assigned_to | ForeignKey(User) | 分配给 |
| created_at | DateTime | 创建时间 |
| updated_at | DateTime | 更新时间 |

#### QuestionTemplate 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 模板ID |
| name | String | 模板名称 (唯一) |
| created_at | DateTime | 创建时间 |
| updated_at | DateTime | 更新时间 |

#### TemplateQuestion 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 问题ID |
| template | ForeignKey(QuestionTemplate) | 所属模板 |
| question_text | String | 问题内容 |
| order | Integer | 排序 |
| is_required | Boolean | 是否必填 |
| placeholder | String | 填写提示 |
| question_type | String | 问题类型 (star/single_choice/text) |
| enable_comment | Boolean | 允许填写评语 |
| star_config | JSON | 星级配置 |
| choices | JSON | 选项 (单选题) |

#### Survey 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 问卷ID |
| name | String | 问卷名称 |
| source_template | ForeignKey(QuestionTemplate) | 来源模板 |
| created_at | DateTime | 创建时间 |

#### SurveyQuestion 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 问题ID |
| survey | ForeignKey(Survey) | 所属问卷 |
| question_text | String | 问题内容 |
| order | Integer | 排序 |
| is_required | Boolean | 是否必填 |
| placeholder | String | 填写提示 |
| question_type | String | 问题类型 |
| enable_comment | Boolean | 允许填写评语 |
| star_config | JSON | 星级配置 |
| choices | JSON | 选项 |

#### SurveyTask 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 任务ID |
| name | String | 任务名称 |
| survey | ForeignKey(Survey) | 所用问卷 |
| assigned_to | ForeignKey(User) | 执行人 |
| start_date | Date | 开始日期 |
| end_date | Date | 结束日期 |
| status | String | 任务状态 (in_progress/completed/archived) |
| created_at | DateTime | 创建时间 |

#### SurveyInvitation 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 邀请ID |
| task | ForeignKey(SurveyTask) | 所属任务 |
| survey | ForeignKey(Survey) | 所属问卷 |
| owner | ForeignKey(Owner) | 业主 |
| status | String | 状态 (pending/in_progress/completed/rejected) |
| phone_call_result | String | 通话结果 |
| call_attempts | Integer | 拨打次数 |
| answers | JSON | 答卷内容 |
| completed_at | DateTime | 完成时间 |
| created_at | DateTime | 创建时间 |
| updated_at | DateTime | 更新时间 |

#### SurveyResponse 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 回答ID |
| invitation | ForeignKey(SurveyInvitation) | 调研邀请 |
| survey | ForeignKey(Survey) | 问卷 |
| owner | ForeignKey(Owner) | 业主 |
| question | ForeignKey(SurveyQuestion) | 问题 |
| answer | JSON | 答案内容 |
| created_at | DateTime | 创建时间 |
| updated_at | DateTime | 更新时间 |

#### SystemLog 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 日志ID |
| user | ForeignKey(User) | 操作用户 |
| action_type | String | 操作类型 |
| description | Text | 操作描述 |
| ip_address | String | IP地址 |
| timestamp | DateTime | 操作时间 |

#### SystemSettings 模型
| 字段名 | 类型 | 描述 |
|--------|------|------|
| id | Integer | 设置ID |
| setting_key | String | 设置键 |
| setting_value | Text | 设置值 |
| description | String | 设置描述 |
| created_at | DateTime | 创建时间 |
| updated_at | DateTime | 更新时间 |

### 2.2 数据库关系
- 一个用户可以创建多个业主和任务
- 一个业主可以被多个任务邀请
- 一个问卷模板可以创建多个问卷
- 一个问卷可以被多个任务使用
- 一个任务可以包含多个邀请
- 一个邀请可以有多个回答（每道题一个）

## 3. API 设计

### 3.1 基础结构
- **API 根路径**: `/api/`
- **认证**: JWT token 通过 Authorization 头传递
- **响应格式**:
  - 成功: `{ "data": {...}, "message": "成功" }`
  - 失败: `{ "error": "错误信息" }`

### 3.2 主要 API 端点

#### 用户管理
| 端点 | 方法 | 功能 | 权限 |
|------|------|------|------|
| `/api/users/login/` | POST | 用户登录 | 无 |
| `/api/users/` | GET | 获取用户列表 | admin |
| `/api/users/` | POST | 创建用户 | admin |
| `/api/users/{id}/` | GET | 获取用户详情 | admin |
| `/api/users/{id}/` | PUT | 更新用户 | admin |
| `/api/users/{id}/` | DELETE | 删除用户 | admin |
| `/api/users/me/` | GET | 获取当前用户信息 | 所有角色 |
| `/api/users/change_password/` | POST | 修改密码 | 所有角色 |
| `/api/users/reset_password/` | POST | 重置密码 | 无 (开发环境) |

#### 业主管理
| 端点 | 方法 | 功能 | 权限 |
|------|------|------|------|
| `/api/owners/` | GET | 获取业主列表 | 所有角色 (过滤) |
| `/api/owners/` | POST | 创建业主 | manager, customer_service |
| `/api/owners/{id}/` | GET | 获取业主详情 | 所有角色 (过滤) |
| `/api/owners/{id}/` | PUT | 更新业主 | manager, customer_service |
| `/api/owners/{id}/` | DELETE | 删除业主 | manager |
| `/api/owners/bulk_import/` | POST | 批量导入业主 | manager |

#### 问卷模板管理
| 端点 | 方法 | 功能 | 权限 |
|------|------|------|------|
| `/api/questiontemplates/` | GET | 获取问卷模板列表 | admin, manager |
| `/api/questiontemplates/` | POST | 创建问卷模板 | admin, manager |
| `/api/questiontemplates/{id}/` | GET | 获取模板详情 | admin, manager |
| `/api/questiontemplates/{id}/` | PUT | 更新模板 | admin, manager |
| `/api/questiontemplates/{id}/` | DELETE | 删除模板 | admin, manager |

#### 问卷管理
| 端点 | 方法 | 功能 | 权限 |
|------|------|------|------|
| `/api/surveys/` | GET | 获取问卷列表 | admin, manager |
| `/api/surveys/` | POST | 创建问卷 | admin, manager |
| `/api/surveys/{id}/` | GET | 获取问卷详情 | admin, manager |
| `/api/surveys/{id}/` | PUT | 更新问卷 | admin, manager |
| `/api/surveys/{id}/` | DELETE | 删除问卷 | admin, manager |
| `/api/surveys/create_from_template/` | POST | 从模板创建问卷 | admin, manager |

#### 任务管理
| 端点 | 方法 | 功能 | 权限 |
|------|------|------|------|
| `/api/surveytasks/` | GET | 获取任务列表 | 所有角色 (过滤) |
| `/api/surveytasks/` | POST | 创建任务 | admin, manager |
| `/api/surveytasks/{id}/` | GET | 获取任务详情 | 所有角色 (过滤) |
| `/api/surveytasks/{id}/` | PUT | 更新任务 | admin, manager |
| `/api/surveytasks/{id}/` | DELETE | 删除任务 | admin, manager |
| `/api/surveytasks/{id}/statistics/` | GET | 获取任务统计 | 所有角色 (过滤) |
| `/api/surveytasks/{id}/export/` | GET | 导出任务结果 | admin, manager |

#### 邀请管理
| 端点 | 方法 | 功能 | 权限 |
|------|------|------|------|
| `/api/surveyinvitations/` | GET | 获取邀请列表 | 所有角色 (过滤) |
| `/api/surveyinvitations/{id}/` | GET | 获取邀请详情 | 所有角色 (过滤) |
| `/api/surveyinvitations/{id}/` | PUT | 更新邀请 | 所有角色 (过滤) |
| `/api/surveyinvitations/{id}/survey_questions/` | GET | 获取问卷题目 | 所有角色 (过滤) |
| `/api/surveyinvitations/{id}/update_call_result/` | POST | 更新通话结果 | customer_service |
| `/api/surveyinvitations/{id}/submit/` | POST | 提交答题结果 | customer_service |
| `/api/surveyinvitations/{id}/update_status/` | POST | 更新邀请状态 | customer_service |

#### 回答管理
| 端点 | 方法 | 功能 | 权限 |
|------|------|------|------|
| `/api/surveyresponses/` | GET | 获取答题详情 | 所有角色 (过滤) |
| `/api/surveyresponses/submit_answers/` | POST | 提交问卷答案 | customer_service |

#### 系统管理
| 端点 | 方法 | 功能 | 权限 |
|------|------|------|------|
| `/api/logs/` | GET | 获取系统日志 | admin |
| `/api/systemsettings/` | GET | 获取系统设置 | 所有角色 |
| `/api/systemsettings/` | POST | 创建系统设置 | admin |
| `/api/systemsettings/{id}/` | PUT | 更新系统设置 | admin |
| `/api/systemsettings/{id}/` | DELETE | 删除系统设置 | admin |
| `/api/systemsettings/get_all_settings/` | GET | 获取所有系统设置 | 所有角色 |
| `/api/systemsettings/update_settings/` | POST | 批量更新系统设置 | admin |

## 4. 核心功能实现

### 4.1 用户认证
- 使用 JWT 进行身份验证
- 登录时生成 token，存储在 localStorage
- 请求拦截器自动添加 Authorization 头
- 响应拦截器处理 401 未授权错误

### 4.2 问卷模板管理
- 支持创建、编辑、删除问卷模板
- 支持添加不同类型的问题（评价题、单选题、问答题）
- 支持问题排序和必填设置

### 4.3 问卷管理
- 从模板创建问卷（模板的快照）
- 支持查看和管理问卷

### 4.4 业主管理
- 支持单个添加和批量导入业主
- 支持按项目、身份、标签筛选业主
- 支持分配业主给客服

### 4.5 任务管理
- 创建任务时选择问卷和业主
- 支持分配任务给客服
- 支持查看任务统计和导出结果

### 4.6 外呼调研
- 记录通话结果
- 填写问卷答案
- 支持必填验证
- 实时更新任务进度

### 4.7 数据统计与导出
- 任务完成率统计
- 平均评分计算
- 导出 Excel 格式的调研结果

### 4.8 系统管理
- 用户管理（创建、编辑、删除用户）
- 系统日志查看
- 系统设置管理

## 5. 开发环境配置

### 5.1 后端环境
1. 安装依赖:
   ```bash
   pip install -r requirements.txt
   ```

2. 数据库迁移:
   ```bash
   python manage.py migrate
   ```

3. 创建超级用户:
   ```bash
   python manage.py createsuperuser
   ```

4. 启动服务:
   ```bash
   python manage.py runserver
   ```

### 5.2 前端环境
1. 安装依赖:
   ```bash
   npm install
   ```

2. 启动服务:
   ```bash
   npm start
   ```

## 6. 部署指南

### 6.1 后端部署
- 使用 Gunicorn 作为 WSGI 服务器
- 使用 Nginx 作为反向代理
- 配置环境变量（数据库连接、密钥等）

### 6.2 前端部署
- 构建静态文件:
  ```bash
  npm run build
  ```
- 部署到 Nginx 或其他静态文件服务器

### 6.3 数据库部署
- 使用 PostgreSQL 作为生产数据库
- 配置定期备份

## 7. 代码规范

### 7.1 后端规范
- **Python 版本**: 3.9+
- **代码风格**: 遵循 PEP 8 规范
- **命名规范**:
  - 类名: `CamelCase`
  - 函数名: `snake_case`
  - 变量名: `snake_case`
  - 常量: `UPPER_CASE`
- **注释**: 关键代码必须有注释，函数必须有文档字符串

### 7.2 前端规范
- **JavaScript 版本**: ES6+
- **代码风格**: 遵循 ESLint 规范
- **命名规范**:
  - 组件名: `PascalCase`
  - 函数名: `camelCase`
  - 变量名: `camelCase`
  - 常量: `UPPER_CASE`
- **注释**: 复杂逻辑必须有注释

## 8. 安全考虑

### 8.1 认证与授权
- 使用 JWT 进行身份验证
- 基于角色的权限控制
- 密码加密存储

### 8.2 数据安全
- 输入验证
- SQL 注入防护（使用 ORM）
- XSS 防护

### 8.3 API 安全
- CORS 配置
- API 访问频率限制
- HTTPS 传输

## 9. 性能优化

### 9.1 后端优化
- 数据库查询优化
- 缓存使用
- 异步处理

### 9.2 前端优化
- 组件懒加载
- 状态管理优化
- 网络请求优化

## 10. 故障排查

### 10.1 常见问题
- **认证失败**: 检查 JWT token 是否有效
- **API 请求失败**: 检查网络连接和后端服务状态
- **权限错误**: 检查用户角色和权限设置
- **数据不一致**: 检查数据库事务和外键约束

### 10.2 日志管理
- 后端: 使用 Django 日志系统
- 前端: 使用控制台日志和错误监控

## 11. 版本控制

### 11.1 分支管理
- `main`: 主分支，稳定版本
- `develop`: 开发分支
- `feature/xxx`: 功能分支
- `bugfix/xxx`: 修复分支

### 11.2 提交规范
- 提交消息格式: `[类型] 描述`
- 类型: feat (新功能), fix (修复), docs (文档), style (样式), refactor (重构), test (测试), chore (构建)

## 12. 开发工具

### 12.1 后端工具
- Django admin: 管理后台
- Django shell: 交互式调试
- pytest: 测试框架

### 12.2 前端工具
- React DevTools: 组件调试
- Redux DevTools: 状态管理调试
- ESLint: 代码质量检查

## 13. 未来扩展

### 13.1 功能扩展
- 支持更多问卷问题类型
- 实现更丰富的数据分析和报表功能
- 支持短信和邮件通知
- 集成第三方客服系统

### 13.2 技术扩展
- 微服务架构
- 容器化部署
- CI/CD 集成
- 监控系统

---

本开发文档将根据项目发展不断更新和完善。