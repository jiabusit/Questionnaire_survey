# 满意度调研系统

## 项目结构

```
satisfaction-survey/
├── backend/                # 后端 Django 项目
│   ├── core/               # 核心应用
│   ├── satisfaction_survey_project/  # 项目配置
│   ├── manage.py           # Django 管理脚本
│   ├── requirements.txt    # Python 依赖
│   └── .env.example        # 环境变量示例
├── frontend/               # 前端 React 项目
│   ├── public/             # 静态文件
│   ├── src/                # 源代码
│   ├── package.json        # NPM 依赖
│   └── .env.example        # 环境变量示例
└── README.md               # 项目说明
```

## 本地开发环境设置

### 后端开发环境

1. 进入后端目录：
   ```bash
   cd backend
   ```

2. 创建虚拟环境：
   ```bash
   python -m venv venv
   ```

3. 激活虚拟环境：
   - Windows: `venv\Scripts\activate`
   - Linux/Mac: `source venv/bin/activate`

4. 安装依赖：
   ```bash
   pip install -r requirements.txt
   ```

5. 复制环境变量示例文件：
   ```bash
   cp .env.example .env
   ```

6. 运行数据库迁移：
   ```bash
   python manage.py migrate
   ```

7. 创建超级用户：
   ```bash
   python manage.py createsuperuser
   ```

8. 启动开发服务器：
   ```bash
   python manage.py runserver
   ```

### 前端开发环境

1. 进入前端目录：
   ```bash
   cd frontend
   ```

2. 安装依赖：
   ```bash
   npm install
   ```

3. 复制环境变量示例文件：
   ```bash
   cp .env.example .env
   ```

4. 启动开发服务器：
   ```bash
   npm start
   ```

## 部署

### 使用 Docker 部署

1. 构建并启动容器：
   ```bash
   docker-compose up -d
   ```

2. 查看容器状态：
   ```bash
   docker-compose ps
   ```

### 手动部署

1. 后端部署：
   - 安装依赖
   - 运行数据库迁移
   - 配置 Nginx 或 Apache 作为反向代理

2. 前端部署：
   - 构建生产版本：`npm run build`
   - 部署构建产物到静态文件服务器
   - 配置 Nginx 或 Apache 提供静态文件

## 技术栈

- 后端：Django, Django REST Framework, JWT 认证
- 前端：React, Ant Design, React Router
- 数据库：SQLite (开发环境), PostgreSQL (生产环境)
- 部署：Nginx/Apache 反向代理
