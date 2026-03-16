import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

# 连接到PostgreSQL服务器
conn = psycopg2.connect(
    host='192.168.220.128',
    port='5432',
    user='postgres',
    password='postgres',
    dbname='postgres'  # 连接到默认的postgres数据库
)

# 设置隔离级别为自动提交
conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)

# 创建游标
cur = conn.cursor()

# 创建数据库
try:
    cur.execute('CREATE DATABASE satisfaction_survey;')
    print('数据库创建成功！')
except psycopg2.errors.DuplicateDatabase:
    print('数据库已存在，跳过创建步骤。')
finally:
    # 关闭游标和连接
    cur.close()
    conn.close()
