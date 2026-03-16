import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { Layout, Menu, theme, Dropdown, Space } from 'antd';
import { UserOutlined, FileTextOutlined, TeamOutlined, BarChartOutlined, DashboardOutlined, BuildOutlined, LogoutOutlined } from '@ant-design/icons';
import './App.css';
import 'antd/dist/antd.css';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

import SurveyManagementPage from './pages/SurveyManagementPage';
import QuestionTemplatePage from './pages/QuestionTemplatePage';
import OwnerManagementPage from './pages/OwnerManagementPage';
import TaskManagementPage from './pages/TaskManagementPage';
import LoginPage from './pages/LoginPage';
import InterviewerPage from './pages/InterviewerPage';
import AdminPage from './pages/AdminPage';
import DataAnalysisReporting from './pages/DataAnalysisReporting';
import { logout, isAuthenticated, getCurrentUser } from './api';

const { Header, Content, Footer, Sider } = Layout;

// 认证检查组件
const RequireAuth = ({ children }) => {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

// 用户菜单
const UserMenu = ({ user, onLogout }) => {
  const items = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: () => {
        onLogout();
        window.location.href = '/login';
      }
    }
  ];
  return (
    <Dropdown menu={{ items }} placement="bottomRight">
      <Space style={{ cursor: 'pointer' }}>
        <UserOutlined />
        {user?.username}
      </Space>
    </Dropdown>
  );
};

// 主布局
const MainLayout = () => {
  const location = useLocation();
  const { token: { colorBgContainer, borderRadiusLG } } = theme.useToken();
  const user = getCurrentUser();

  const handleLogout = () => {
    logout();
  };

  // 构建菜单项，根据用户角色显示不同菜单
  let menuItems = [];
  
  if (user?.role === 'admin') {
    // 管理员：所有菜单
    menuItems = [
      { key: '/surveys', icon: <FileTextOutlined />, label: <Link to="/surveys">问卷管理</Link> },
      { key: '/question-templates', icon: <BuildOutlined />, label: <Link to="/question-templates">问题模板</Link> },
      { key: '/owners', icon: <TeamOutlined />, label: <Link to="/owners">业主管理</Link> },
      { key: '/tasks', icon: <TeamOutlined />, label: <Link to="/tasks">任务管理</Link> },
      { key: '/interviewer', icon: <UserOutlined />, label: <Link to="/interviewer">外呼调研</Link> },
      { key: '/reporting', icon: <BarChartOutlined />, label: <Link to="/reporting">数据分析与报告</Link> },
      { key: '/admin', icon: <UserOutlined />, label: <Link to="/admin">系统管理</Link> },
    ];
  } else if (user?.role === 'manager') {
    // 经理：除了系统管理外的所有菜单
    menuItems = [
      { key: '/surveys', icon: <FileTextOutlined />, label: <Link to="/surveys">问卷管理</Link> },
      { key: '/question-templates', icon: <BuildOutlined />, label: <Link to="/question-templates">问题模板</Link> },
      { key: '/owners', icon: <TeamOutlined />, label: <Link to="/owners">业主管理</Link> },
      { key: '/tasks', icon: <TeamOutlined />, label: <Link to="/tasks">任务管理</Link> },
      { key: '/interviewer', icon: <UserOutlined />, label: <Link to="/interviewer">外呼调研</Link> },
      { key: '/reporting', icon: <BarChartOutlined />, label: <Link to="/reporting">数据分析与报告</Link> },
    ];
  } else if (user?.role === 'customer_service') {
    // 客服：可以看到外呼调研和业主管理
    menuItems = [
      { key: '/interviewer', icon: <UserOutlined />, label: <Link to="/interviewer">外呼调研</Link> },
      { key: '/owners', icon: <TeamOutlined />, label: <Link to="/owners">业主管理</Link> },
    ];
  }

  // 根据用户角色设置默认路由
  let defaultPath = '/surveys';
  if (user?.role === 'customer_service') {
    defaultPath = '/interviewer';
  } else if (user?.role === 'manager') {
    defaultPath = '/tasks';
  }
  
  const selectedKey = location.pathname === '/' ? defaultPath : location.pathname;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible>
        <div className="demo-logo-vertical" />
        <Menu theme="dark" selectedKeys={[selectedKey]} mode="inline" items={menuItems} />
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: colorBgContainer, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>满意度调研系统</h2>
          <UserMenu user={user} onLogout={handleLogout} />
        </Header>
        <Content style={{ margin: '0 16px' }}>
          <div style={{ padding: 24, minHeight: 360, background: colorBgContainer, borderRadius: borderRadiusLG, margin: '16px 0' }}>
            <Routes>
              <Route index element={<DefaultRoute />} />
              <Route path="surveys" element={<SurveyManagementPage />} />
              <Route path="question-templates" element={<QuestionTemplatePage />} />
              <Route path="owners" element={<OwnerManagementPage />} />
              <Route path="tasks" element={<TaskManagementPage />} />
              <Route path="interviewer" element={<InterviewerPage />} />
              <Route path="reporting" element={<DataAnalysisReporting />} />
              <Route path="admin" element={<AdminPage />} />
            </Routes>
          </div>
        </Content>
        <Footer style={{ textAlign: 'center' }}>满意度调研系统 ©2026</Footer>
      </Layout>
    </Layout>
  );
};

// 默认路由组件，根据用户角色动态跳转
const DefaultRoute = () => {
  const user = getCurrentUser();
  
  if (user?.role === 'customer_service') {
    return <Navigate to="/interviewer" replace />;
  } else if (user?.role === 'manager') {
    return <Navigate to="/tasks" replace />;
  } else {
    return <Navigate to="/surveys" replace />;
  }
};

// 主入口
const AppContent = () => {
  return (
    <DndProvider backend={HTML5Backend}>
      <Router>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route 
            path="/*" 
            element={
              <RequireAuth>
                <MainLayout />
              </RequireAuth>
            }
          />
        </Routes>
      </Router>
    </DndProvider>
  );
};

function App() {
  return <AppContent />;
}

export default App;
