"""
自定义 JWT 认证 - 手动实现，不依赖 PyJWT
"""
import base64
import hmac
import hashlib
import json
from datetime import datetime, timedelta
from django.conf import settings
from rest_framework import authentication, exceptions
from .models import User


def base64url_encode(data):
    """Base64 URL 安全的编码"""
    if isinstance(data, str):
        data = data.encode('utf-8')
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode('utf-8')


def base64url_decode(data):
    """Base64 URL 安全的解码"""
    padding = 4 - (len(data) % 4)
    if padding != 4:
        data += '=' * padding
    return base64.urlsafe_b64decode(data)


def create_signature(encoded_header, encoded_payload, secret):
    """创建 HMAC-SHA256 签名"""
    message = f"{encoded_header}.{encoded_payload}".encode('utf-8')
    return base64url_encode(hmac.new(secret.encode('utf-8'), message, hashlib.sha256).digest())


class JWTAuthentication(authentication.BaseAuthentication):
    """JWT 认证类"""
    
    def authenticate(self, request):
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return None
        
        try:
            prefix, token = auth_header.split(' ')
            if prefix.lower() != 'bearer':
                return None
        except ValueError:
            return None
        
        return self.authenticate_token(token)
    
    def authenticate_token(self, token):
        try:
            parts = token.split('.')
            if len(parts) != 3:
                raise exceptions.AuthenticationFailed('无效的 Token 格式')
            
            encoded_header, encoded_payload, signature = parts
            
            # 验证签名
            expected_signature = create_signature(
                encoded_header, encoded_payload, settings.SECRET_KEY
            )
            if not hmac.compare_digest(signature, expected_signature):
                raise exceptions.AuthenticationFailed('签名验证失败')
            
            # 解码 payload
            payload_json = base64url_decode(encoded_payload)
            payload = json.loads(payload_json)
            
            # 检查过期时间
            exp = payload.get('exp')
            if exp:
                exp_datetime = datetime.fromtimestamp(exp)
                if exp_datetime < datetime.utcnow():
                    raise exceptions.AuthenticationFailed('Token 已过期')
            
        except json.JSONDecodeError:
            raise exceptions.AuthenticationFailed('无效的 Token 数据')
        except Exception as e:
            raise exceptions.AuthenticationFailed(f'Token 验证失败: {str(e)}')
        
        try:
            user = User.objects.get(id=payload.get('user_id'))
        except User.DoesNotExist:
            raise exceptions.AuthenticationFailed('用户不存在')
        
        if not user.is_active:
            raise exceptions.AuthenticationFailed('用户已被禁用')
        
        return (user, token)


def generate_token(user):
    """生成 JWT Token"""
    header = {
        'alg': 'HS256',
        'typ': 'JWT'
    }
    
    payload = {
        'user_id': user.id,
        'username': user.username,
        'role': user.role,
        'exp': int((datetime.utcnow() + timedelta(days=7)).timestamp()),
        'iat': int(datetime.utcnow().timestamp())
    }
    
    # 编码 header 和 payload
    encoded_header = base64url_encode(json.dumps(header, separators=(',', ':')))
    encoded_payload = base64url_encode(json.dumps(payload, separators=(',', ':')))
    
    # 创建签名
    signature = create_signature(encoded_header, encoded_payload, settings.SECRET_KEY)
    
    return f"{encoded_header}.{encoded_payload}.{signature}"
