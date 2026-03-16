
"""
初始化角色权限脚本
"""

import os
import django

# 设置Django环境
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'satisfaction_survey_project.settings')
django.setup()

from core.models import RolePermission


def init_permissions():
    """初始化默认角色权限"""
    
    # 所有权限列表
    all_permissions = [
        'users_view', 'users_create', 'users_edit', 'users_delete',
        'owners_view', 'owners_create', 'owners_edit', 'owners_delete',
        'surveys_view', 'surveys_create', 'surveys_edit', 'surveys_delete',
        'templates_view', 'templates_create', 'templates_edit', 'templates_delete',
        'tasks_view', 'tasks_create', 'tasks_edit', 'tasks_delete',
        'responses_view', 'responses_export',
        'logs_view',
        'settings_edit'
    ]
    
    # 管理员：所有权限都允许
    for perm in all_permissions:
        RolePermission.objects.get_or_create(
            role='admin',
            permission=perm,
            defaults={'is_allowed': True}
        )
    
    # 运营经理：大部分权限允许
    manager_permissions = [
        'users_view', 'owners_view', 'owners_create', 'owners_edit', 'owners_delete',
        'surveys_view', 'surveys_create', 'surveys_edit', 'surveys_delete',
        'templates_view', 'templates_create', 'templates_edit', 'templates_delete',
        'tasks_view', 'tasks_create', 'tasks_edit', 'tasks_delete',
        'responses_view', 'responses_export',
        'logs_view'
    ]
    
    for perm in all_permissions:
        is_allowed = perm in manager_permissions
        RolePermission.objects.get_or_create(
            role='manager',
            permission=perm,
            defaults={'is_allowed': is_allowed}
        )
    
    # 客服：只有查看和操作任务的权限
    cs_permissions = [
        'owners_view', 'owners_create',
        'surveys_view',
        'templates_view',
        'tasks_view',
        'responses_view'
    ]
    
    for perm in all_permissions:
        is_allowed = perm in cs_permissions
        RolePermission.objects.get_or_create(
            role='customer_service',
            permission=perm,
            defaults={'is_allowed': is_allowed}
        )
    
    print("角色权限初始化完成！")


if __name__ == '__main__':
    init_permissions()
