import requests
import json

# 测试登录API
login_url = 'http://localhost:8000/api/users/login/'
login_data = {
    'username': 'admin',
    'password': 'admin123'
}

print('测试登录API...')
try:
    response = requests.post(login_url, json=login_data)
    print(f'登录响应状态码: {response.status_code}')
    print(f'登录响应内容: {response.json()}')
    
    if response.status_code == 200:
        token = response.json().get('token')
        print(f'获取到的令牌: {token}')
        
        # 测试业主列表API
        owners_url = 'http://localhost:8000/api/owners/'
        headers = {
            'Authorization': f'Bearer {token}'
        }
        
        print('\n测试业主列表API...')
        owners_response = requests.get(owners_url, headers=headers)
        print(f'业主列表响应状态码: {owners_response.status_code}')
        print(f'业主列表响应内容: {owners_response.json()}')
    else:
        print('登录失败')
except Exception as e:
    print(f'测试过程中出现错误: {str(e)}')
