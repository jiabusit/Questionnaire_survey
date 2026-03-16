from django.db import models
from django.contrib.auth.models import AbstractUser

# 扩展 Django 默认用户模型，用于管理员、运营经理、客服角色
class User(AbstractUser):
    USER_ROLES = (
        ('admin', '管理员'),
        ('manager', '运营经理'),
        ('customer_service', '客服'),
    )
    role = models.CharField(max_length=20, choices=USER_ROLES, default='customer_service', verbose_name="用户角色")

    # 解决与auth.User的groups和user_permissions字段冲突
    groups = models.ManyToManyField(
        'auth.Group',
        verbose_name='groups',
        blank=True,
        help_text='The groups this user belongs to. A user will get all permissions granted to each of their groups.',
        related_name="core_user_set", # 自定义related_name
        related_query_name="user",
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        verbose_name='user permissions',
        blank=True,
        help_text='Specific permissions for this user.',
        related_name="core_user_permissions_set", # 自定义related_name
        related_query_name="user",
    )

    class Meta:
        verbose_name = "用户"
        verbose_name_plural = "用户"


# 权限模型
class RolePermission(models.Model):
    """角色权限模型"""
    ROLE_CHOICES = (
        ('admin', '管理员'),
        ('manager', '运营经理'),
        ('customer_service', '客服'),
    )
    
    PERMISSION_CHOICES = (
        ('users_view', '查看用户'),
        ('users_create', '创建用户'),
        ('users_edit', '编辑用户'),
        ('users_delete', '删除用户'),
        ('owners_view', '查看业主'),
        ('owners_create', '创建业主'),
        ('owners_edit', '编辑业主'),
        ('owners_delete', '删除业主'),
        ('surveys_view', '查看问卷'),
        ('surveys_create', '创建问卷'),
        ('surveys_edit', '编辑问卷'),
        ('surveys_delete', '删除问卷'),
        ('templates_view', '查看模板'),
        ('templates_create', '创建模板'),
        ('templates_edit', '编辑模板'),
        ('templates_delete', '删除模板'),
        ('tasks_view', '查看任务'),
        ('tasks_create', '创建任务'),
        ('tasks_edit', '编辑任务'),
        ('tasks_delete', '删除任务'),
        ('responses_view', '查看回答'),
        ('responses_export', '导出回答'),
        ('logs_view', '查看日志'),
        ('settings_edit', '编辑设置'),
    )
    
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, verbose_name="角色")
    permission = models.CharField(max_length=30, choices=PERMISSION_CHOICES, verbose_name="权限")
    is_allowed = models.BooleanField(default=False, verbose_name="是否允许")
    
    class Meta:
        unique_together = ('role', 'permission')
        verbose_name = "角色权限"
        verbose_name_plural = "角色权限"

# 业主信息模型
class Owner(models.Model):
    name = models.CharField(max_length=100, verbose_name="姓名")
    phone = models.CharField(max_length=20, unique=True, verbose_name="电话")
    project = models.CharField(max_length=100, blank=True, null=True, verbose_name="所属项目")
    identity = models.CharField(max_length=50, blank=True, null=True, verbose_name="身份")
    room_number_alias = models.CharField(max_length=50, verbose_name="房号简称")
    tags = models.CharField(max_length=255, blank=True, null=True, verbose_name="业主标签", help_text="用于分类，例如：楼栋、单元等")
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, verbose_name="创建者")
    assigned_to = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_owners', verbose_name="分配给")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="创建时间")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="更新时间")

    def __str__(self):
        return f"{self.name} - {self.room_number_alias}"

    class Meta:
        verbose_name = "业主"
        verbose_name_plural = "业主"


class QuestionTemplate(models.Model):
    """
    问卷模板（问题集合）
    """
    name = models.CharField(max_length=255, verbose_name="模板名称", unique=True)
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="创建时间")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="更新时间")

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = "问卷模板"
        verbose_name_plural = verbose_name

class TemplateQuestion(models.Model):
    """
    模板中的单个问题
    """
    template = models.ForeignKey(QuestionTemplate, related_name='questions', on_delete=models.CASCADE, verbose_name="所属模板")
    question_text = models.CharField(max_length=255, verbose_name="问题内容")
    order = models.PositiveIntegerField(default=0, verbose_name="排序")
    is_required = models.BooleanField(default=True, verbose_name="是否必填")
    placeholder = models.CharField(max_length=255, blank=True, null=True, verbose_name="填写提示")

    QUESTION_TYPE_CHOICES = [
        ('star', '评价题'),
        ('single_choice', '单选题'),
        ('text', '问答题'),
    ]
    question_type = models.CharField(max_length=50, choices=QUESTION_TYPE_CHOICES, default='star', verbose_name="问题类型")

    # Type-specific fields
    enable_comment = models.BooleanField(default=True, verbose_name="允许填写评语")
    star_config = models.JSONField(null=True, blank=True, verbose_name="星级配置")
    choices = models.JSONField(null=True, blank=True, verbose_name="选项 (单选题)") # e.g., [{"label": "A", "value": "Option A"}]

    class Meta:
        ordering = ['order']
        verbose_name = "模板问题"
        verbose_name_plural = verbose_name


class Survey(models.Model):
    """
    问卷 - 模板的一个快照
    """
    name = models.CharField(max_length=255, verbose_name="问卷名称")
    source_template = models.ForeignKey(QuestionTemplate, on_delete=models.SET_NULL, null=True, blank=True, verbose_name="来源模板")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

    class Meta:
        verbose_name = "问卷"
        verbose_name_plural = verbose_name

class SurveyQuestion(models.Model):
    """
    问卷中的具体问题 - 模板问题的一个快照
    """
    survey = models.ForeignKey(Survey, related_name='questions', on_delete=models.CASCADE, verbose_name="所属问卷")
    # Fields copied from TemplateQuestion
    question_text = models.CharField(max_length=255, verbose_name="问题内容")
    order = models.PositiveIntegerField(default=0, verbose_name="排序")
    is_required = models.BooleanField(default=True, verbose_name="是否必填")
    placeholder = models.CharField(max_length=255, blank=True, null=True, verbose_name="填写提示")
    question_type = models.CharField(max_length=50, verbose_name="问题类型")
    enable_comment = models.BooleanField(default=True, verbose_name="允许填写评语")
    star_config = models.JSONField(null=True, blank=True, verbose_name="星级配置")
    choices = models.JSONField(null=True, blank=True, verbose_name="选项")

    class Meta:
        ordering = ['order']
        verbose_name = "问卷问题"
        verbose_name_plural = verbose_name


# 调研任务
class SurveyTask(models.Model):
    TASK_STATUS = (
        ('in_progress', '进行中'),
        ('completed', '已结束'),
        ('archived', '已归档'),
    )
    name = models.CharField(max_length=255, verbose_name="任务名称")
    survey = models.ForeignKey(Survey, on_delete=models.PROTECT, verbose_name="所用问卷")
    owners = models.ManyToManyField(Owner, through='SurveyInvitation', verbose_name="调研业主")
    assigned_to = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, verbose_name="执行人")
    start_date = models.DateField(verbose_name="开始日期")
    end_date = models.DateField(verbose_name="结束日期")
    status = models.CharField(max_length=20, choices=TASK_STATUS, default='in_progress', verbose_name="任务状态")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
    
    class Meta:
        verbose_name = "调研任务"
        verbose_name_plural = verbose_name

# 调研邀请/回执
class SurveyInvitation(models.Model):
    task = models.ForeignKey(SurveyTask, on_delete=models.CASCADE, related_name='invitations')
    survey = models.ForeignKey(Survey, on_delete=models.CASCADE, null=True, blank=True)
    owner = models.ForeignKey(Owner, on_delete=models.CASCADE, related_name='invitations')

    INVITATION_STATUS = (
        ('pending', '未开始'),
        ('in_progress', '进行中'),
        ('completed', '已完成'),
        ('rejected', '已拒绝'),
    )
    status = models.CharField(max_length=20, choices=INVITATION_STATUS, default='pending', verbose_name="状态")
    
    # 通话结果
    CALL_RESULT = (
        ('connected', '已接通'),
        ('not_connected', '未接通'),
        ('empty_number', '空号'),
        ('not_answered', '未接'),
        ('wrong_number', '错号'),
    )
    phone_call_result = models.CharField(max_length=20, choices=CALL_RESULT, null=True, blank=True, verbose_name="通话结果")
    call_attempts = models.PositiveIntegerField(default=0, verbose_name="拨打次数")
    
    # 以JSON格式存储每个问题的答案
    # e.g. {"question_id_1": {"rating": 5, "comment": "..."}, "question_id_2": {"choice": "A"}}
    answers = models.JSONField(null=True, blank=True, verbose_name="答卷内容")
    
    completed_at = models.DateTimeField(null=True, blank=True, verbose_name="完成时间")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('survey', 'owner')
        verbose_name = "调研邀请"
        verbose_name_plural = verbose_name


class SurveyResponse(models.Model):
    """
    问卷回答 - 存储每一份问卷的答案
    """
    invitation = models.ForeignKey(SurveyInvitation, on_delete=models.CASCADE, related_name='responses', verbose_name="调研邀请")
    survey = models.ForeignKey(Survey, on_delete=models.CASCADE, verbose_name="问卷")
    owner = models.ForeignKey(Owner, on_delete=models.CASCADE, verbose_name="业主")
    question = models.ForeignKey(SurveyQuestion, on_delete=models.CASCADE, verbose_name="问题")
    answer = models.JSONField(verbose_name="答案内容")
    created_at = models.DateTimeField(auto_now_add=True, verbose_name="创建时间")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="更新时间")

    class Meta:
        verbose_name = "问卷回答"
        verbose_name_plural = "问卷回答"
        unique_together = ('invitation', 'question')


class SystemLog(models.Model):
    """
    系统操作日志 - 记录系统中的重要操作
    """
    ACTION_TYPES = (
        ('create', '创建'),
        ('update', '更新'),
        ('delete', '删除'),
        ('login', '登录'),
        ('logout', '登出'),
        ('import', '导入'),
        ('export', '导出'),
        ('start_call', '开始外呼'),
        ('update_call_result', '更新通话结果'),
        ('submit_survey', '提交问卷'),
    )
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, verbose_name='操作用户')
    action_type = models.CharField(max_length=20, choices=ACTION_TYPES, verbose_name='操作类型')
    description = models.TextField(verbose_name='操作描述', blank=True, null=True)
    owner = models.CharField(max_length=100, verbose_name='业主', blank=True, null=True)
    task = models.CharField(max_length=255, verbose_name='任务', blank=True, null=True)
    survey = models.CharField(max_length=255, verbose_name='问卷', blank=True, null=True)
    status = models.CharField(max_length=50, verbose_name='状态', blank=True, null=True)
    ip_address = models.CharField(max_length=50, verbose_name='IP地址', blank=True, null=True)
    timestamp = models.DateTimeField(auto_now_add=True, verbose_name='操作时间')

    class Meta:
        ordering = ['-timestamp']
        verbose_name = "系统日志"
        verbose_name_plural = "系统日志"

    def __str__(self):
        return f"{self.user.username if self.user else '未知用户'} - {self.action_type} - {self.timestamp}"


class SystemSettings(models.Model):
    """
    系统设置 - 存储系统配置信息
    """
    setting_key = models.CharField(max_length=100, unique=True, verbose_name='设置键')
    setting_value = models.TextField(verbose_name='设置值')
    description = models.CharField(max_length=255, blank=True, null=True, verbose_name='设置描述')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')

    class Meta:
        verbose_name = "系统设置"
        verbose_name_plural = "系统设置"

    def __str__(self):
        return f"{self.setting_key} - {self.setting_value}"
