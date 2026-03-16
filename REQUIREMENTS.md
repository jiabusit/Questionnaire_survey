# 满意度调研系统 - 需完善的功能

## 一、发现的问题

### 1. 缺少用户创建 API
- 目前只能通过 Django admin 创建用户
- 需要添加：创建用户、用户登录、权限验证

### 2. 调研邀请状态更新 API 缺失
- 当前状态：pending → in_progress → completed/rejected
- 需要添加：更新答题状态、提交答案的 API

### 3. 批量导入业主重复处理
- 电话号码已设置 unique
- bulk_create 已配置 ignore_conflicts=True
- 但返回信息不够明确

### 4. 缺少统计功能
- 无法查看：任务完成率、评分统计、导出报表

---

## 二、需要新增的功能

### 1. 答题状态更新接口
```
POST /api/surveyinvitations/{id}/submit/
Body: {
    "status": "completed",
    "answers": {
        "1": {"rating": 5, "comment": "很好"},
        "2": {"choice": "A"}
    }
}
```

### 2. 任务统计接口
```
GET /api/surveytasks/{id}/statistics/
Return: {
    "total": 10,
    "completed": 6,
    "pending": 3,
    "rejected": 1,
    "avg_rating": 4.5
}
```

### 3. 导出功能
- 导出任务结果为 Excel

### 4. 用户认证
- JWT 登录
- 权限控制（客服只能看自己分配的任务）

---

## 三、数据库建议

### 添加字段
- `SurveyInvitation.phone_call_result` - 通话结果（接通/未接通/空号）
- `SurveyInvitation.call_attempts` - 拨打次数
- `SurveyTask.status` - 任务状态（进行中/已结束）

---

## 四、前端需要
- 登录页面
- 业主管理页面（导入、列表、搜索）
- 问卷模板管理
- 任务管理（创建、分配业主）
- 外呼页面（显示业主信息、填写答案）
- 统计报表页面

---

请根据以上需求完善系统功能。
