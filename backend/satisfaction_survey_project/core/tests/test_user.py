from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from ..models import User

class UserViewSetTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        # 创建测试用户
        self.admin_user = User.objects.create_user(
            username='admin',
            password='admin123',
            email='admin@example.com',
            role='admin'
        )
        self.manager_user = User.objects.create_user(
            username='manager',
            password='manager123',
            email='manager@example.com',
            role='manager'
        )
        self.cs_user = User.objects.create_user(
            username='cs',
            password='cs123',
            email='cs@example.com',
            role='customer_service'
        )
    
    def test_login_success(self):
        """测试登录成功"""
        url = reverse('user-login')
        data = {
            'username': 'admin',
            'password': 'admin123'
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('token', response.data)
        self.assertIn('user', response.data)
    
    def test_login_failure_invalid_credentials(self):
        """测试登录失败 - 无效凭据"""
        url = reverse('user-login')
        data = {
            'username': 'admin',
            'password': 'wrongpassword'
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertIn('error', response.data)
    
    def test_login_failure_missing_fields(self):
        """测试登录失败 - 缺少字段"""
        url = reverse('user-login')
        data = {
            'username': 'admin'
            # 缺少密码
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('error', response.data)
    
    def test_get_current_user(self):
        """测试获取当前用户信息"""
        # 先登录获取token
        url = reverse('user-login')
        data = {
            'username': 'admin',
            'password': 'admin123'
        }
        login_response = self.client.post(url, data, format='json')
        token = login_response.data['token']
        
        # 使用token获取当前用户信息
        url = reverse('user-me')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], 'admin')
        self.assertEqual(response.data['role'], 'admin')
    
    def test_change_password(self):
        """测试修改密码"""
        # 先登录获取token
        url = reverse('user-login')
        data = {
            'username': 'admin',
            'password': 'admin123'
        }
        login_response = self.client.post(url, data, format='json')
        token = login_response.data['token']
        
        # 修改密码
        url = reverse('user-change_password')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        data = {
            'old_password': 'admin123',
            'new_password': 'newadmin123'
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], '密码修改成功')
        
        # 验证新密码是否生效
        url = reverse('user-login')
        data = {
            'username': 'admin',
            'password': 'newadmin123'
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
    
    def test_reset_password(self):
        """测试重置密码"""
        url = reverse('user-reset_password')
        data = {
            'username': 'admin'
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('已重置', response.data['status'])
        
        # 验证密码是否重置为admin123
        url = reverse('user-login')
        data = {
            'username': 'admin',
            'password': 'admin123'
        }
        response = self.client.post(url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)