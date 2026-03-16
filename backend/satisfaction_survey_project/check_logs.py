import os
import django

# 设置 Django 环境
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'satisfaction_survey_project.settings')
django.setup()

# 导入 SystemLog 模型
from core.models import SystemLog

# 打印操作记录数量
print('操作记录数量:', SystemLog.objects.count())

# 打印最近的操作记录
print('最近的操作记录:')
logs = SystemLog.objects.order_by('-timestamp')[:5]
for log in logs:
    print(f'{log.timestamp} - {log.action_type} - {log.owner} - {log.task} - {log.survey} - {log.status}')
