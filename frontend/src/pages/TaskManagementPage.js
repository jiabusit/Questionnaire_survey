
import React, { useState, useEffect, useMemo } from 'react';
import { Table, Button, Modal, Form, Input, message, Space, Select, DatePicker, Transfer, Tag, Row, Col, Spin } from 'antd';
import dayjs from 'dayjs';
import api from '../api';
import { getCurrentUser } from '../api';

const { Option } = Select;

const TaskManagementPage = () => {
  const user = getCurrentUser();
  const isAdmin = user?.role === 'admin';
  const isManager = user?.role === 'manager';
  const isCustomerService = user?.role === 'customer_service';
  
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isTaskModalVisible, setIsTaskModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
  const [viewingTask, setViewingTask] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [owners, setOwners] = useState([]);
  const [surveys, setSurveys] = useState([]);
  
  const [targetKeys, setTargetKeys] = useState([]);
  const [filters, setFilters] = useState({ project: null, identity: null, tags: null, assignedTo: null });
  const [form] = Form.useForm();
  const [selectedAssignedTo, setSelectedAssignedTo] = useState(null);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/surveytasks/');
      let filteredTasks = response.data;
      
      // 客服只能看到分配给自己的任务
      if (isCustomerService) {
        filteredTasks = response.data.filter(task => task.assigned_to === user.id);
      } else {
        // 经理和管理员可以按客服筛选
        if (filters.assignedTo) {
          filteredTasks = filteredTasks.filter(task => task.assigned_to === filters.assignedTo);
        }
      }
      
      setTasks(filteredTasks);
    } catch (error) {
      console.error('获取任务列表失败:', error.response?.data || error.message);
      message.error('获取任务列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await api.get('/api/users/');
      // 过滤出客服角色的用户
      const customerServiceUsers = response.data.filter(user => user.role === 'customer_service');
      setUsers(customerServiceUsers);
    } catch (error) {
      console.error('获取用户列表失败:', error.response?.data || error.message);
    }
  };

  const fetchOwners = async () => {
    try {
      const response = await api.get('/api/owners/');
      setOwners(response.data);
    } catch (error) {
      console.error('获取业主列表失败:', error.response?.data || error.message);
    }
  };

  const fetchSurveys = async () => {
    try {
      const response = await api.get('/api/surveys/');
      setSurveys(response.data);
    } catch (error) {
      console.error('获取问卷列表失败:', error.response?.data || error.message);
    }
  };

  const fetchTaskDetail = async (taskId) => {
    setDetailLoading(true);
    try {
      const response = await api.get(`/api/surveytasks/${taskId}/`);
      setViewingTask(response.data);
      setIsDetailModalVisible(true);
    } catch (error) {
      console.error('获取任务详情失败:', error.response?.data || error.message);
      message.error('获取任务详情失败');
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    fetchUsers();
    fetchOwners();
    fetchSurveys();
  }, []);

  const handleEditTask = (task) => {
    setEditingTask(task);
    form.setFieldsValue({
        name: task.name,
        survey: task.survey,
        assigned_to: task.assigned_to,
        dates: [dayjs(task.start_date), dayjs(task.end_date)],
    });
    // 设置selectedAssignedTo状态
    setSelectedAssignedTo(task.assigned_to);
    setTargetKeys(task.invitations.map(inv => inv.owner.toString()));
    setIsTaskModalVisible(true);
  };

  const handleSaveTask = async () => {
    try {
        const values = await form.validateFields();
        const payload = {
            name: values.name,
            survey: values.survey,
            assigned_to: values.assigned_to,
            start_date: values.dates[0].format('YYYY-MM-DD'),
            end_date: values.dates[1].format('YYYY-MM-DD'),
            owner_ids: targetKeys,
        };

        if (editingTask) {
            await api.put(`/api/surveytasks/${editingTask.id}/`, payload);
            message.success('任务更新成功');
        } else {
            await api.post('/api/surveytasks/', payload);
            message.success('任务创建成功');
        }
        setIsTaskModalVisible(false);
        fetchTasks();
    } catch (error) {
        message.error('任务保存失败');
        console.error('Task save error:', error.response?.data || error.message);
    }
  };

  const handleDeleteTask = async (id) => {
      try {
          await api.delete(`/api/surveytasks/${id}/`);
          message.success('任务删除成功');
          fetchTasks();
      } catch (error) {
          console.error('任务删除失败:', error.response?.data || error.message);
          message.error('任务删除失败');
      }
  };

  const { projectOptions, identityOptions, tagOptions } = useMemo(() => {
    const projects = new Set();
    const identities = new Set();
    const tags = new Set();
    owners.forEach(o => {
        if (o.project) projects.add(o.project);
        if (o.identity) identities.add(o.identity);
        if (o.tags) o.tags.split(/[,，]/).forEach(t => tags.add(t.trim()));
    });
    return {
        projectOptions: [...projects].map(p => ({ label: p, value: p })),
        identityOptions: [...identities].map(i => ({ label: i, value: i })),
        tagOptions: [...tags].map(t => ({ label: t, value: t }))
    }
  }, [owners]);

  // 获取已被分配的业主ID列表
  const getAssignedOwnerIds = useMemo(() => {
    const assignedIds = new Set();
    // 只需要考虑当前正在编辑的任务，不需要考虑其他任务
    if (editingTask) {
      editingTask.invitations?.forEach(inv => {
        if (inv.owner) {
          assignedIds.add(inv.owner.toString());
        }
      });
    } else {
      // 对于新建任务，需要考虑当前选择的问卷下已分配的业主
      const selectedSurveyId = form.getFieldValue('survey');
      if (selectedSurveyId) {
        tasks.forEach(task => {
          if (task.survey === selectedSurveyId) {
            task.invitations?.forEach(inv => {
              if (inv.owner) {
                assignedIds.add(inv.owner.toString());
              }
            });
          }
        });
      }
    }
    return assignedIds;
  }, [editingTask, form, tasks]);

  // 监听表单中分配给字段的变化
  const handleAssignedToChange = (value) => {
    setSelectedAssignedTo(value);
  };

  const filteredOwners = useMemo(() => {
    return owners.filter(o => {
        const projectMatch = !filters.project || o.project === filters.project;
        const identityMatch = !filters.identity || o.identity === filters.identity;
        const tagMatch = !filters.tags || o.tags?.split(/[,，]/).some(t => t.trim() === filters.tags);
        // 过滤掉当前任务中已分配的业主
        const notAssigned = !getAssignedOwnerIds.has(o.id.toString());
        // 当选择了客服时，只显示分配给该客服的业主
        const assignedToMatch = !selectedAssignedTo || o.assigned_to === selectedAssignedTo;
        return projectMatch && identityMatch && tagMatch && notAssigned && assignedToMatch;
    }).map(o => ({ ...o, key: o.id.toString() }));
  }, [owners, filters, getAssignedOwnerIds, selectedAssignedTo]);

  const invitationColumns = [
      { title: '业主姓名', dataIndex: 'owner_name', key: 'owner_name' },
      { title: '联系电话', dataIndex: 'owner_phone', key: 'owner_phone' },
      { title: '状态', dataIndex: 'status', key: 'status', render: status => <Tag color={status === 'completed' ? 'green' : (status === 'rejected' ? 'volcano' : 'geekblue')}>{status.toUpperCase()}</Tag> },
      { title: '通话结果', dataIndex: 'phone_call_result', key: 'phone_call_result', render: result => {
              if (!result) return '-';
              const resultMap = {
                  'connected': { label: '已接通', color: 'green' },
                  'not_connected': { label: '未接通', color: 'orange' },
                  'empty_number': { label: '空号', color: 'red' },
                  'not_answered': { label: '未接', color: 'orange' },
                  'wrong_number': { label: '错号', color: 'red' }
              };
              const config = resultMap[result] || { label: result, color: 'default' };
              return <Tag color={config.color}>{config.label}</Tag>;
          } },
      { title: '拨打次数', dataIndex: 'call_attempts', key: 'call_attempts' },
      { title: '问卷答案', dataIndex: 'answers', key: 'answers', render: answers => {
              if (!answers) return '-';
              const answerCount = Object.keys(answers).length;
              return <span>{answerCount} 个问题已回答</span>;
          } },
      { title: '完成时间', dataIndex: 'completed_at', key: 'completed_at' },
  ];

  // 任务列，根据用户角色显示不同的操作按钮
  const taskColumns = [
    { title: '任务名称', dataIndex: 'name', key: 'name' },
    { title: '所用问卷', dataIndex: 'survey_name', key: 'survey' },
    { title: '起止日期', key: 'dates', render: (_, r) => `${r.start_date} ~ ${r.end_date}` },
    { title: '已邀业主', key: 'invitations', render: (_, r) => r.invitations?.length || 0 },
    {
      title: '完成进度',
      key: 'progress',
      render: (_, r) => {
        const total = r.invitations?.length || 0;
        const completed = r.invitations?.filter(inv => inv.status === 'completed').length || 0;
        const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
        return (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span>{progress}%</span>
              <span>{completed}/{total}</span>
            </div>
            <div style={{ width: '100%', height: '6px', backgroundColor: '#f0f0f0', borderRadius: '3px' }}>
              <div 
                style={{ 
                  width: `${progress}%`, 
                  height: '100%', 
                  backgroundColor: progress === 100 ? '#52c41a' : progress > 50 ? '#1890ff' : '#faad14',
                  borderRadius: '3px' 
                }} 
              />
            </div>
          </div>
        );
      },
    },
    { 
      title: '创建时间', 
      dataIndex: 'created_at', 
      key: 'created_at',
      render: (created_at) => {
        if (!created_at) return '-';
        // 转换为北京时间
        const date = new Date(created_at);
        return date.toLocaleString('zh-CN', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
      }
    },
    { title: '分配给', dataIndex: 'assigned_to_username', key: 'assigned_to' },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button onClick={() => fetchTaskDetail(record.id)}>详情</Button>
          {(isAdmin || isManager) && (
            <>
              <Button onClick={() => handleEditTask(record)}>编辑</Button>
              <Button danger onClick={() => handleDeleteTask(record.id)}>删除</Button>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <h2>任务管理</h2>
      {(isAdmin || isManager) && (
        <Button type="primary" style={{ marginBottom: 16 }} onClick={() => { setEditingTask(null); form.resetFields(); setTargetKeys([]); setIsTaskModalVisible(true); }}>新建任务</Button>
      )}
      {(isAdmin || isManager) && (
        <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center' }}>
          <span style={{ marginRight: 8 }}>按客服筛选：</span>
          <Select 
            allowClear 
            placeholder="选择客服" 
            style={{ width: 200 }} 
            options={users.map(u => ({ label: u.username, value: u.id }))}
            onChange={val => {
              setFilters(f => ({ ...f, assignedTo: val }));
              fetchTasks();
            }}
          />
        </div>
      )}
      <Table columns={taskColumns} dataSource={tasks} loading={loading} rowKey="id" />
      {(isAdmin || isManager) && (
        <Modal title={editingTask ? '编辑任务' : '新建任务'} open={isTaskModalVisible} onOk={handleSaveTask} onCancel={() => setIsTaskModalVisible(false)} width={900} destroyOnHidden>
          <Form form={form} layout="vertical">
            <Form.Item name="name" label="任务名称" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item name="survey" label="选择问卷" rules={[{ required: true }]}><Select options={surveys.map(s => ({ label: s.name, value: s.id }))} /></Form.Item>
            <Form.Item name="assigned_to" label="分配给">
            <Select 
              allowClear 
              placeholder="选择任务负责人" 
              options={users.map(u => ({ label: u.username, value: u.id }))}
              onChange={handleAssignedToChange}
            />
          </Form.Item>
            <Form.Item name="dates" label="起止日期" rules={[{ required: true }]}><DatePicker.RangePicker format="YYYY-MM-DD" /></Form.Item>
            <Form.Item label="选择业主">
              <Row gutter={16} style={{ marginBottom: 8 }}>
                  <Col><Select allowClear placeholder="按项目筛选" options={projectOptions} style={{width: 150}} onChange={val => setFilters(f => ({...f, project: val}))} /></Col>
                  <Col><Select allowClear placeholder="按身份筛选" options={identityOptions} style={{width: 150}} onChange={val => setFilters(f => ({...f, identity: val}))} /></Col>
                  <Col><Select allowClear placeholder="按标签筛选" options={tagOptions} style={{width: 150}} onChange={val => setFilters(f => ({...f, tags: val}))} /></Col>
              </Row>
              <Transfer
                dataSource={filteredOwners}
                targetKeys={targetKeys}
                onChange={(nextTargetKeys) => setTargetKeys(nextTargetKeys)}
                render={item => item.name}
                styles={{ section: { width: 'calc(50% - 24px)', height: 300 } }}
                showSearch
                filterOption={(inputValue, item) => item.name.toLowerCase().indexOf(inputValue.toLowerCase()) !== -1 || item.phone.indexOf(inputValue) !== -1}
              />
            </Form.Item>
          </Form>
        </Modal>
      )}
      <Modal title={`任务详情: ${viewingTask?.name}`} open={isDetailModalVisible} onCancel={() => setIsDetailModalVisible(false)} footer={null} width={900}>
        {detailLoading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <Spin size="large" />
            <p style={{ marginTop: '16px' }}>加载中...</p>
          </div>
        ) : (
          viewingTask ? (
            <Table 
              columns={invitationColumns} 
              dataSource={viewingTask.invitations} 
              rowKey="id" 
              pagination={false}
              expandable={{
                expandedRowRender: record => (
                  <div style={{ padding: '16px', backgroundColor: '#f5f5f5' }}>
                    <h4>问卷答案详情</h4>
                    {record.answers ? (
                      <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                        {JSON.stringify(record.answers, null, 2)}
                      </pre>
                    ) : (
                      <p>无答案</p>
                    )}
                  </div>
                ),
              }}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <p>无任务详情</p>
            </div>
          )
        )}
      </Modal>
    </div>
  );
};

export default TaskManagementPage;
