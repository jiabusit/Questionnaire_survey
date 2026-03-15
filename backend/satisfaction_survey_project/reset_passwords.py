#!/usr/bin/env python
import os
import django

# 设置 Django 环境
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'satisfaction_survey_project.settings')
django.setup()

from core.models import User

# 重置用户密码
def reset_passwords():
    users = User.objects.all()
    print("现有用户:")
    for user in users:
        print(f"用户名: {user.username}, 角色: {user.role}")
        user.set_password('admin123')
        user.save()
        print(f"已重置 {user.username} 的密码为 admin123")

if __name__ == "__main__":
    reset_passwords()
