from django.contrib import admin
from .models import User, Owner, QuestionTemplate, TemplateQuestion, Survey, SurveyQuestion, SurveyTask, SurveyInvitation, SurveyResponse

# 自定义用户管理
class UserAdmin(admin.ModelAdmin):
    list_display = ('username', 'email', 'role', 'is_active', 'date_joined')
    list_filter = ('role', 'is_active')
    search_fields = ('username', 'email')
    ordering = ('-date_joined',)

# 自定义业主管理
class OwnerAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'project', 'identity', 'room_number_alias', 'tags')
    list_filter = ('project', 'identity')
    search_fields = ('name', 'phone', 'room_number_alias')
    ordering = ('name',)

# 自定义问卷模板管理
class TemplateQuestionInline(admin.TabularInline):
    model = TemplateQuestion
    extra = 1
    fields = ('question_text', 'order', 'is_required', 'question_type', 'placeholder')

class QuestionTemplateAdmin(admin.ModelAdmin):
    list_display = ('name', 'created_at', 'updated_at')
    search_fields = ('name',)
    ordering = ('-created_at',)
    inlines = [TemplateQuestionInline]

# 自定义问卷管理
class SurveyQuestionInline(admin.TabularInline):
    model = SurveyQuestion
    extra = 0
    fields = ('question_text', 'order', 'is_required', 'question_type', 'placeholder')

class SurveyAdmin(admin.ModelAdmin):
    list_display = ('name', 'source_template', 'created_at')
    search_fields = ('name',)
    ordering = ('-created_at',)
    inlines = [SurveyQuestionInline]

# 自定义调研任务管理
class SurveyInvitationInline(admin.TabularInline):
    model = SurveyInvitation
    extra = 0
    fields = ('owner', 'status', 'phone_call_result', 'call_attempts', 'completed_at')

class SurveyTaskAdmin(admin.ModelAdmin):
    list_display = ('name', 'survey', 'assigned_to', 'start_date', 'end_date', 'status')
    list_filter = ('status', 'assigned_to')
    search_fields = ('name', 'survey__name')
    ordering = ('-created_at',)
    inlines = [SurveyInvitationInline]

# 自定义调研邀请管理
class SurveyInvitationAdmin(admin.ModelAdmin):
    list_display = ('task', 'owner', 'status', 'phone_call_result', 'call_attempts', 'completed_at')
    list_filter = ('status', 'phone_call_result')
    search_fields = ('task__name', 'owner__name', 'owner__phone')
    ordering = ('-created_at',)

# 自定义问卷回答管理
class SurveyResponseAdmin(admin.ModelAdmin):
    list_display = ('invitation', 'survey', 'owner', 'question', 'created_at')
    search_fields = ('invitation__task__name', 'owner__name', 'question__question_text')
    ordering = ('-created_at',)

# 注册模型到管理后台
admin.site.register(User, UserAdmin)
admin.site.register(Owner, OwnerAdmin)
admin.site.register(QuestionTemplate, QuestionTemplateAdmin)
admin.site.register(Survey, SurveyAdmin)
admin.site.register(SurveyTask, SurveyTaskAdmin)
admin.site.register(SurveyInvitation, SurveyInvitationAdmin)
admin.site.register(SurveyResponse, SurveyResponseAdmin)
