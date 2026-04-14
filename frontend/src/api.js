// API 配置
import axios from 'axios';

// 使用相对路径，依赖于 package.json 中的 proxy 配置
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '';

// 创建 axios 实例
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

// 请求拦截器 - 添加 JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    console.log('API请求:', config.url);
    console.log('Token存在:', !!token);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('添加Authorization头');
    }
    return config;
  },
  (error) => {
    console.error('请求拦截器错误:', error);
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理 401 未授权
api.interceptors.response.use(
  (response) => {
    console.log('API响应:', response.config.url, '状态码:', response.status);
    return response;
  },
  (error) => {
    console.error('API错误:', error.config?.url, '状态码:', error.response?.status);
    console.error('错误详情:', error.response?.data);
    if (error.response?.status === 401) {
      // Token 无效或过期，清除本地存储并跳转到登录
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// 登录
export const login = async (username, password) => {
  const response = await api.post('/api/users/login/', { username, password });
  const { token, user } = response.data;
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  return { token, user };
};

// 登出
export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

// 获取当前用户
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

// 检查是否已登录
export const isAuthenticated = () => {
  return !!localStorage.getItem('token');
};

export default api;
