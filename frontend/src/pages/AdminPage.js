import React, { useState, useEffect, useCallback } from 'react';
import { Card, Table, Button, Space, Modal, Form, Input, Select, message, Tabs, Tag, DatePicker, Descriptions, Divider, Switch, Upload, Result, Checkbox } from 'antd';
import { 
  PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined, HistoryOutlined, 
  SettingOutlined, DatabaseOutlined, BarChartOutlined, LockOutlined,
  ImportOutlined, ExportOutlined, ReloadOutlined
} from '@ant-design/icons';
import { getCurrentUser } from '../api';
import api from '../api';

const { Option } = Select;
const { RangePicker } = DatePicker;
const { Dragger } = Upload;

const AdminPage = () => {
  // 获取当前用户
  const user = getCurrentUser();
  
  // 检查是否是管理员
  const isAdmin = user?.role === 'admin';
  
  // 状态管理
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isUserModalVisible, setIsUserModalVisible] = useState(false);
  const [isSystemSettingsModalVisible, setIsSystemSettingsModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm] = Form.useForm();
  const [systemSettingsForm] = Form.useForm();
  const [dateRange, setDateRange] = useState(null);
  const [systemSettings, setSystemSettings] = useState({
    siteName: '满意度调研系统',
    enableEmailNotifications: true,
    enableSmsNotifications: false,
    maxLoginAttempts: 5,
    sessionTimeout: 30,
  });

  // 状态管理
  const [searchText, setSearchText] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  
  // 角色管理相关状态
  const [roles, setRoles] = useState([
    { key: 'admin', name: '管理员', description: '拥有所有权限' },
    { key: 'manager', name: '运营经理', description: '管理调研任务和问卷' },
    { key: 'customer_service', name: '客服', description: '执行调研任务' }
  ]);
  const [roleUsers, setRoleUsers] = useState({});
  const [isRoleModalVisible, setIsRoleModalVisible] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleForm] = Form.useForm();
  const [permissions, setPermissions] = useState({});
  const [rolePermissions, setRolePermissions] = useState({});

  // 获取用户列表
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/users/');
      setUsers(response.data);
    } catch (error) {
      message.error('获取用户列表失败');
    } finally {
      setLoading(false);
    }
  }, []);

  // 处理搜索
  const handleSearch = (value) => {
    setSearchText(value);
    // 这里可以添加搜索逻辑
  };

  // 处理批量删除
  const handleBatchDelete = async () => {
    if (selectedUserIds.length === 0) {
      message.warning('请选择要删除的用户');
      return;
    }
    try {
      for (const id of selectedUserIds) {
        await api.delete(`/api/users/${id}/`);
      }
      message.success('批量删除成功');
      setSelectedUserIds([]);
      fetchUsers();
    } catch (error) {
      message.error('批量删除失败');
    }
  };

  // 获取系统操作日志
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      // 构建查询参数
      let params = {};
      if (dateRange) {
        params.start_date = dateRange[0].format('YYYY-MM-DD');
        params.end_date = dateRange[1].format('YYYY-MM-DD');
      }
      
      const response = await api.get('/api/logs/', { params });
      setLogs(response.data);
    } catch (error) {
      message.error('获取系统日志失败');
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  // 获取系统设置
  const fetchSystemSettings = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/system-settings/get_all_settings/');
      // 转换设置值为正确的类型
      const settings = {
        siteName: response.data.siteName || '满意度调研系统',
        enableEmailNotifications: response.data.enableEmailNotifications === 'true',
        enableSmsNotifications: response.data.enableSmsNotifications === 'true',
        maxLoginAttempts: parseInt(response.data.maxLoginAttempts) || 5,
        sessionTimeout: parseInt(response.data.sessionTimeout) || 30,
      };
      setSystemSettings(settings);
    } catch (error) {
      message.error('获取系统设置失败');
    } finally {
      setLoading(false);
    }
  }, []);

  // 按角色分组用户
  useEffect(() => {
    if (users.length > 0) {
      const groupedUsers = {};
      roles.forEach(role => {
        groupedUsers[role.key] = users.filter(user => user.role === role.key);
      });
      setRoleUsers(groupedUsers);
    }
  }, [users, roles]);

  // 处理角色权限编辑
  const handleEditRole = (role) => {
    setEditingRole(role);
    // 获取该角色的所有权限
    const rolePerms = rolePermissions[role.key] || [];
    roleForm.setFieldsValue({
      name: role.name,
      description: role.description,
      permissions: rolePerms
    });
    setIsRoleModalVisible(true);
  };

  // 处理角色权限保存
  const handleSaveRole = async () => {
    try {
      const values = await roleForm.validateFields();
      const selectedPerms = values.permissions;
      
      // 构建权限数据
      const permissionsData = [];
      // 所有可能的权限
      const allPermissions = [
        'users_view', 'users_create', 'users_edit', 'users_delete',
        'owners_view', 'owners_create', 'owners_edit', 'owners_delete',
        'surveys_view', 'surveys_create', 'surveys_edit', 'surveys_delete',
        'templates_view', 'templates_create', 'templates_edit', 'templates_delete',
        'tasks_view', 'tasks_create', 'tasks_edit', 'tasks_delete',
        'responses_view', 'responses_export',
        'logs_view',
        'settings_edit'
      ];
      
      allPermissions.forEach(perm => {
        permissionsData.push({
          role: editingRole.key,
          permission: perm,
          is_allowed: selectedPerms.includes(perm)
        });
      });
      
      // 调用API批量更新权限
      await api.post('/api/role-permissions/bulk_update/', {
        permissions: permissionsData
      });
      
      message.success('角色权限更新成功');
      setIsRoleModalVisible(false);
      // 重新获取权限
      fetchRolePermissions();
    } catch (error) {
      message.error('操作失败');
    }
  };

  // 获取角色权限
  const fetchRolePermissions = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/role-permissions/');
      const permissionsData = response.data;
      
      // 按角色组织权限
      const rolePerms = {};
      const permGroups = {};
      
      permissionsData.forEach(perm => {
        if (!rolePerms[perm.role]) {
          rolePerms[perm.role] = [];
        }
        if (perm.is_allowed) {
          rolePerms[perm.role].push(perm.permission);
        }
        
        // 按模块组织权限
        const permModule = perm.permission.split('_')[0];
        if (!permGroups[permModule]) {
          permGroups[permModule] = [];
        }
        if (!permGroups[permModule].includes(perm.permission)) {
          permGroups[permModule].push(perm.permission);
        }
      });
      
      setRolePermissions(rolePerms);
      setPermissions(permGroups);
    } catch (error) {
      message.error('获取角色权限失败');
    } finally {
      setLoading(false);
    }
  }, []);

  // 初始化数据
  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    } else if (activeTab === 'logs') {
      fetchLogs();
    } else if (activeTab === 'settings') {
      fetchSystemSettings();
    } else if (activeTab === 'roles') {
      fetchRolePermissions();
    }
  }, [activeTab, dateRange, fetchUsers, fetchLogs, fetchSystemSettings, fetchRolePermissions]);

  // 处理标签切换
  const handleTabChange = (key) => {
    setActiveTab(key);
  };

  // 处理用户编辑
  const handleEditUser = (user) => {
    setEditingUser(user);
    userForm.setFieldsValue({
      username: user.username,
      email: user.email,
      role: user.role,
      password: ''
    });
    setIsUserModalVisible(true);
  };

  // 处理用户保存
  const handleSaveUser = async () => {
    try {
      const values = await userForm.validateFields();
      const payload = {
        username: values.username,
        email: values.email,
        role: values.role
      };
      if (values.password) {
        payload.password = values.password;
      }

      if (editingUser) {
        await api.put(`/api/users/${editingUser.id}/`, payload);
        message.success('用户更新成功');
      } else {
        await api.post('/api/users/', payload);
        message.success('用户创建成功');
      }
      setIsUserModalVisible(false);
      fetchUsers();
    } catch (error) {
      message.error('操作失败');
    }
  };

  // 处理用户删除
  const handleDeleteUser = async (id) => {
    try {
      await api.delete(`/api/users/${id}/`);
      message.success('用户删除成功');
      fetchUsers();
    } catch (error) {
      message.error('删除失败');
    }
  };

  // 处理系统设置保存
  const handleSaveSystemSettings = async () => {
    try {
      const values = await systemSettingsForm.validateFields();
      // 转换设置值为字符串类型
      const settingsData = {
        siteName: values.siteName,
        enableEmailNotifications: values.enableEmailNotifications.toString(),
        enableSmsNotifications: values.enableSmsNotifications.toString(),
        maxLoginAttempts: values.maxLoginAttempts.toString(),
        sessionTimeout: values.sessionTimeout.toString(),
      };
      // 调用API保存系统设置
      await api.post('/api/system-settings/update_settings/', settingsData);
      setSystemSettings(values);
      message.success('系统设置保存成功');
      setIsSystemSettingsModalVisible(false);
    } catch (error) {
      message.error('操作失败');
    }
  };

  // 处理数据导入
  const handleImport = (file) => {
    // 这里应该处理文件导入逻辑
    message.success('数据导入成功');
    return false;
  };

  // 处理数据导出
  const handleExport = () => {
    // 这里应该处理数据导出逻辑
    message.success('数据导出成功');
  };

  // 用户表格列
  const userColumns = [
    { title: '用户名', dataIndex: 'username', key: 'username' },
    { title: '邮箱', dataIndex: 'email', key: 'email' },
    { 
      title: '角色', 
      dataIndex: 'role', 
      key: 'role',
      render: (role) => {
        const roleMap = {
          'admin': { label: '管理员', color: 'red' },
          'manager': { label: '运营经理', color: 'orange' },
          'customer_service': { label: '客服', color: 'blue' }
        };
        const config = roleMap[role] || { label: role, color: 'default' };
        return <Tag color={config.color}>{config.label}</Tag>;
      }
    },
    { title: '创建时间', dataIndex: 'date_joined', key: 'date_joined' },
    { 
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button icon={<EditOutlined />} onClick={() => handleEditUser(record)}>编辑</Button>
          <Button danger icon={<DeleteOutlined />} onClick={() => handleDeleteUser(record.id)}>删除</Button>
        </Space>
      ),
    },
  ];

  // 系统日志表格列
  const logColumns = [
    { title: '操作时间', dataIndex: 'timestamp', key: 'timestamp' },
    { title: '操作用户', dataIndex: 'user', key: 'user' },
    { title: '操作类型', dataIndex: 'action_type', key: 'action_type' },
    { title: '操作描述', dataIndex: 'description', key: 'description' },
    { title: 'IP地址', dataIndex: 'ip_address', key: 'ip_address' },
  ];

  // 如果不是管理员，显示权限不足提示
  if (!isAdmin) {
    return (
      <Result
        status="403"
        title="权限不足"
        subTitle="您没有权限访问系统管理页面"
        extra={
          <Button type="primary" href="/">
            返回首页
          </Button>
        }
      />
    );
  }

  return (
    <div>
      <h2>系统管理</h2>
      <Tabs activeKey={activeTab} onChange={handleTabChange} style={{ marginBottom: 16 }}>
        <Tabs.TabPane tab={<><UserOutlined /> 用户管理</>} key="users">
          <Card>
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Button 
                type="primary" 
                icon={<PlusOutlined />}
                onClick={() => {
                  setEditingUser(null);
                  userForm.resetFields();
                  setIsUserModalVisible(true);
                }}
              >
                新增用户
              </Button>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Input.Search 
                  placeholder="搜索用户" 
                  onSearch={handleSearch} 
                  style={{ width: 200, marginRight: 8 }} 
                />
                <Button 
                  danger 
                  icon={<DeleteOutlined />} 
                  onClick={handleBatchDelete}
                  disabled={selectedUserIds.length === 0}
                >
                  批量删除
                </Button>
              </div>
            </div>
            <Table 
              columns={userColumns} 
              dataSource={users} 
              rowKey="id" 
              loading={loading}
              rowSelection={{
                selectedRowKeys: selectedUserIds,
                onChange: (selectedRowKeys) => {
                  setSelectedUserIds(selectedRowKeys);
                },
              }}
            />
          </Card>
        </Tabs.TabPane>
        
        <Tabs.TabPane tab={<><HistoryOutlined /> 系统操作日志</>} key="logs">
          <Card>
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>系统操作日志</h3>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <Input.Search 
                  placeholder="搜索日志" 
                  style={{ width: 200, marginRight: 8 }} 
                />
                <RangePicker onChange={setDateRange} style={{ marginRight: 8 }} />
                <Button icon={<ExportOutlined />}>导出日志</Button>
              </div>
            </div>
            <Table 
              columns={logColumns} 
              dataSource={logs} 
              rowKey="id" 
              loading={loading} 
              pagination={{ pageSize: 20 }}
              expandable={{
                expandedRowRender: record => (
                  <div style={{ padding: '16px', backgroundColor: '#f5f5f5' }}>
                    <p><strong>详细信息:</strong></p>
                    <p>操作时间: {record.timestamp}</p>
                    <p>操作用户: {record.user}</p>
                    <p>操作类型: {record.action_type}</p>
                    <p>操作描述: {record.description}</p>
                    <p>IP地址: {record.ip_address}</p>
                  </div>
                ),
              }}
            />
          </Card>
        </Tabs.TabPane>
        
        <Tabs.TabPane tab={<><SettingOutlined /> 系统设置</>} key="settings">
          <Card>
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>系统设置</h3>
              <Button 
                type="primary" 
                icon={<EditOutlined />} 
                onClick={() => {
                  systemSettingsForm.setFieldsValue(systemSettings);
                  setIsSystemSettingsModalVisible(true);
                }}
              >
                编辑设置
              </Button>
            </div>
            
            <Descriptions bordered column={2}>
              <Descriptions.Item label="系统名称">{systemSettings.siteName}</Descriptions.Item>
              <Descriptions.Item label="邮件通知">
                {systemSettings.enableEmailNotifications ? '启用' : '禁用'}
              </Descriptions.Item>
              <Descriptions.Item label="短信通知">
                {systemSettings.enableSmsNotifications ? '启用' : '禁用'}
              </Descriptions.Item>
              <Descriptions.Item label="最大登录尝试次数">{systemSettings.maxLoginAttempts}</Descriptions.Item>
              <Descriptions.Item label="会话超时时间(分钟)">{systemSettings.sessionTimeout}</Descriptions.Item>
            </Descriptions>
          </Card>
        </Tabs.TabPane>
        
        <Tabs.TabPane tab={<><DatabaseOutlined /> 数据管理</>} key="data">
          <Card>
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>数据管理</h3>
              <Space>
                <Button icon={<ImportOutlined />} onClick={handleImport}>导入数据</Button>
                <Button icon={<ExportOutlined />} onClick={handleExport}>导出数据</Button>
                <Button icon={<ReloadOutlined />}>刷新数据</Button>
              </Space>
            </div>
            
            <Divider orientation="left">数据导入</Divider>
            <Dragger 
              name="file" 
              multiple={false} 
              beforeUpload={handleImport} 
              style={{ marginBottom: 16 }}
            >
              <p className="ant-upload-drag-icon">
                <DatabaseOutlined />
              </p>
              <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
              <p className="ant-upload-hint">
                支持 Excel、CSV 格式文件
              </p>
            </Dragger>
            
            <Divider orientation="left">数据统计</Divider>
            <Descriptions bordered column={2}>
              <Descriptions.Item label="用户数量">{users.length}</Descriptions.Item>
              <Descriptions.Item label="问卷模板数量">--</Descriptions.Item>
              <Descriptions.Item label="调研任务数量">--</Descriptions.Item>
              <Descriptions.Item label="业主数量">--</Descriptions.Item>
            </Descriptions>
          </Card>
        </Tabs.TabPane>
        
        <Tabs.TabPane tab={<><BarChartOutlined /> 数据分析</>} key="analytics">
          <Card>
            <h3>数据分析</h3>
            <p>数据分析功能正在开发中...</p>
          </Card>
        </Tabs.TabPane>
        
        <Tabs.TabPane tab={<><LockOutlined /> 角色管理</>} key="roles">
          <Card>
            <div style={{ marginBottom: 16 }}>
              <h3>角色管理</h3>
              <p>管理系统角色和权限分配</p>
            </div>
            
            <div style={{ marginBottom: 16 }}>
              <h4>角色列表</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                {roles.map(role => (
                  <Card key={role.key} style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                      <div>
                        <h5>{role.name}</h5>
                        <p style={{ color: '#666', fontSize: '12px' }}>{role.description}</p>
                      </div>
                      <Button 
                        type="primary" 
                        icon={<EditOutlined />} 
                        onClick={() => handleEditRole(role)}
                      >
                        编辑权限
                      </Button>
                    </div>
                    
                    <div>
                      <h6>权限列表:</h6>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                        {(rolePermissions[role.key] || []).map(permission => {
                          const permissionMap = {
                            'users_view': '查看用户',
                            'users_create': '创建用户',
                            'users_edit': '编辑用户',
                            'users_delete': '删除用户',
                            'owners_view': '查看业主',
                            'owners_create': '创建业主',
                            'owners_edit': '编辑业主',
                            'owners_delete': '删除业主',
                            'surveys_view': '查看问卷',
                            'surveys_create': '创建问卷',
                            'surveys_edit': '编辑问卷',
                            'surveys_delete': '删除问卷',
                            'templates_view': '查看模板',
                            'templates_create': '创建模板',
                            'templates_edit': '编辑模板',
                            'templates_delete': '删除模板',
                            'tasks_view': '查看任务',
                            'tasks_create': '创建任务',
                            'tasks_edit': '编辑任务',
                            'tasks_delete': '删除任务',
                            'responses_view': '查看回答',
                            'responses_export': '导出回答',
                            'logs_view': '查看日志',
                            'settings_edit': '编辑设置'
                          };
                          return (
                            <Tag key={permission} color="blue">
                              {permissionMap[permission] || permission}
                            </Tag>
                          );
                        })}
                      </div>
                    </div>
                    
                    <Divider style={{ margin: '16px 0' }} />
                    
                    <div>
                      <h6>对应人员:</h6>
                      {roleUsers[role.key] && roleUsers[role.key].length > 0 ? (
                        <ul style={{ marginTop: 8, paddingLeft: 20 }}>
                          {roleUsers[role.key].map(user => (
                            <li key={user.id}>{user.username} ({user.email})</li>
                          ))}
                        </ul>
                      ) : (
                        <p style={{ color: '#999', fontSize: '14px' }}>暂无人员</p>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </Card>
        </Tabs.TabPane>
      </Tabs>

      {/* 用户编辑模态框 */}
      <Modal 
        title={editingUser ? '编辑用户' : '新增用户'} 
        open={isUserModalVisible} 
        onOk={handleSaveUser} 
        onCancel={() => setIsUserModalVisible(false)} 
        destroyOnHidden
      >
        <Form form={userForm} layout="vertical">
          <Form.Item name="username" label="用户名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="邮箱" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true }]}>
            <Select>
              <Option value="admin">管理员</Option>
              <Option value="manager">运营经理</Option>
              <Option value="customer_service">客服</Option>
            </Select>
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[editingUser ? {} : { required: true }]}>
            <Input.Password placeholder={editingUser ? '留空表示不修改密码' : '请输入密码'} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 系统设置编辑模态框 */}
      <Modal 
        title="编辑系统设置" 
        open={isSystemSettingsModalVisible} 
        onOk={handleSaveSystemSettings} 
        onCancel={() => setIsSystemSettingsModalVisible(false)} 
        destroyOnHidden
        width={600}
      >
        <Form form={systemSettingsForm} layout="vertical">
          <Form.Item name="siteName" label="系统名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="enableEmailNotifications" label="启用邮件通知">
            <Switch />
          </Form.Item>
          <Form.Item name="enableSmsNotifications" label="启用短信通知">
            <Switch />
          </Form.Item>
          <Form.Item name="maxLoginAttempts" label="最大登录尝试次数" rules={[{ required: true, type: 'number', min: 1, max: 10 }]}>
            <Input type="number" />
          </Form.Item>
          <Form.Item name="sessionTimeout" label="会话超时时间(分钟)" rules={[{ required: true, type: 'number', min: 5, max: 120 }]}>
            <Input type="number" />
          </Form.Item>
        </Form>
      </Modal>

      {/* 角色权限编辑模态框 */}
      <Modal 
        title={`编辑${editingRole?.name}权限`} 
        open={isRoleModalVisible} 
        onOk={handleSaveRole} 
        onCancel={() => setIsRoleModalVisible(false)} 
        destroyOnHidden
        width={800}
      >
        <Form form={roleForm} layout="vertical">
          <Form.Item name="name" label="角色名称" rules={[{ required: true }]}>
            <Input disabled />
          </Form.Item>
          <Form.Item name="description" label="角色描述" rules={[{ required: true }]}>
            <Input disabled />
          </Form.Item>
          <Form.Item name="permissions" label="权限分配" rules={[{ required: true }]}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
              {/* 用户管理权限 */}
              <Card title="用户管理" bordered={false} style={{ marginBottom: 16 }}>
                <Checkbox.Group>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Checkbox value="users_view">查看用户</Checkbox>
                    <Checkbox value="users_create">创建用户</Checkbox>
                    <Checkbox value="users_edit">编辑用户</Checkbox>
                    <Checkbox value="users_delete">删除用户</Checkbox>
                  </div>
                </Checkbox.Group>
              </Card>
              
              {/* 业主管理权限 */}
              <Card title="业主管理" bordered={false} style={{ marginBottom: 16 }}>
                <Checkbox.Group>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Checkbox value="owners_view">查看业主</Checkbox>
                    <Checkbox value="owners_create">创建业主</Checkbox>
                    <Checkbox value="owners_edit">编辑业主</Checkbox>
                    <Checkbox value="owners_delete">删除业主</Checkbox>
                  </div>
                </Checkbox.Group>
              </Card>
              
              {/* 问卷管理权限 */}
              <Card title="问卷管理" bordered={false} style={{ marginBottom: 16 }}>
                <Checkbox.Group>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Checkbox value="surveys_view">查看问卷</Checkbox>
                    <Checkbox value="surveys_create">创建问卷</Checkbox>
                    <Checkbox value="surveys_edit">编辑问卷</Checkbox>
                    <Checkbox value="surveys_delete">删除问卷</Checkbox>
                  </div>
                </Checkbox.Group>
              </Card>
              
              {/* 模板管理权限 */}
              <Card title="模板管理" bordered={false} style={{ marginBottom: 16 }}>
                <Checkbox.Group>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Checkbox value="templates_view">查看模板</Checkbox>
                    <Checkbox value="templates_create">创建模板</Checkbox>
                    <Checkbox value="templates_edit">编辑模板</Checkbox>
                    <Checkbox value="templates_delete">删除模板</Checkbox>
                  </div>
                </Checkbox.Group>
              </Card>
              
              {/* 任务管理权限 */}
              <Card title="任务管理" bordered={false} style={{ marginBottom: 16 }}>
                <Checkbox.Group>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Checkbox value="tasks_view">查看任务</Checkbox>
                    <Checkbox value="tasks_create">创建任务</Checkbox>
                    <Checkbox value="tasks_edit">编辑任务</Checkbox>
                    <Checkbox value="tasks_delete">删除任务</Checkbox>
                  </div>
                </Checkbox.Group>
              </Card>
              
              {/* 其他权限 */}
              <Card title="其他权限" bordered={false} style={{ marginBottom: 16 }}>
                <Checkbox.Group>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Checkbox value="responses_view">查看回答</Checkbox>
                    <Checkbox value="responses_export">导出回答</Checkbox>
                    <Checkbox value="logs_view">查看日志</Checkbox>
                    <Checkbox value="settings_edit">编辑设置</Checkbox>
                  </div>
                </Checkbox.Group>
              </Card>
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default AdminPage;