import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Layout, Menu, theme } from 'antd';
import { UserOutlined, FileTextOutlined, TeamOutlined, BarChartOutlined, DashboardOutlined, BuildOutlined } from '@ant-design/icons';
import './App.css';
import 'antd/dist/antd.css';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

import SurveyManagementPage from './pages/SurveyManagementPage';
import QuestionTemplatePage from './pages/QuestionTemplatePage';
import OwnerTaskManagementPage from './pages/OwnerTaskManagementPage';

const { Header, Content, Footer, Sider } = Layout;

// Placeholder Components
const InterviewerUI = () => <div><h1>调研人员操作界面</h1></div>;
const DataAnalysisReporting = () => <div><h1>数据分析与报告</h1></div>;
const Dashboard = () => <div><h1>满意度看板</h1></div>;

// The inner component that has access to router context
const AppLayout = () => {
  const location = useLocation();
  const { token: { colorBgContainer, borderRadiusLG } } = theme.useToken();

  const menuItems = [
    { key: '/surveys', icon: <FileTextOutlined />, label: <Link to="/surveys">问卷管理</Link> },
    { key: '/question-templates', icon: <BuildOutlined />, label: <Link to="/question-templates">问题模板</Link> },
    { key: '/owner-task-management', icon: <TeamOutlined />, label: <Link to="/owner-task-management">业主与任务管理</Link> },
    { key: '/interviewer', icon: <UserOutlined />, label: <Link to="/interviewer">调研人员操作界面</Link> },
    { key: '/reporting', icon: <BarChartOutlined />, label: <Link to="/reporting">数据分析与报告</Link> },
    { key: '/dashboard', icon: <DashboardOutlined />, label: <Link to="/dashboard">满意度看板</Link> },
  ];

  // Handle root path to select the first menu item
  const selectedKey = location.pathname === '/' ? '/surveys' : location.pathname;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible>
        <div className="demo-logo-vertical" />
        <Menu theme="dark" selectedKeys={[selectedKey]} mode="inline" items={menuItems} />
      </Sider>
      <Layout>
        <Header style={{ padding: 0, background: colorBgContainer }}>
          <h2 style={{ paddingLeft: 24, margin: 0 }}>满意度调研系统</h2>
        </Header>
        <Content style={{ margin: '0 16px' }}>
          <div style={{ padding: 24, minHeight: 360, background: colorBgContainer, borderRadius: borderRadiusLG, margin: '16px 0' }}>
            <Routes>
              <Route path="/" element={<SurveyManagementPage />} />
              <Route path="/surveys" element={<SurveyManagementPage />} />
              <Route path="/question-templates" element={<QuestionTemplatePage />} />
              <Route path="/owner-task-management" element={<OwnerTaskManagementPage />} />
              <Route path="/interviewer" element={<InterviewerUI />} />
              <Route path="/reporting" element={<DataAnalysisReporting />} />
              <Route path="/dashboard" element={<Dashboard />} />
            </Routes>
          </div>
        </Content>
        <Footer style={{ textAlign: 'center' }}>满意度调研系统 ©2026 Created by Gemini</Footer>
      </Layout>
    </Layout>
  );
};

// The main App component wraps everything in providers
function App() {
  return (
    <DndProvider backend={HTML5Backend}>
      <Router>
        <AppLayout />
      </Router>
    </DndProvider>
  );
}

export default App;
