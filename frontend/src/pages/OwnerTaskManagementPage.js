import React, { useState, useEffect, useMemo } from 'react';
import { Table, Button, Modal, Form, Input, message, Space, Tabs, Upload, Select, DatePicker, Transfer, Tag, Row, Col, Spin } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import api from '../api';
import * as XLSX from 'xlsx';
import dayjs from 'dayjs';
import { getCurrentUser } from '../api';

const { Option } = Select;

const OwnerManager = ({ onOwnersUpdate }) => {
  const user = getCurrentUser();
  const isAdmin = user?.role === 'admin';
  const isManager = user?.role === 'manager';
  const isCustomerService = user?.role === 'customer_service';
  
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingOwner, setEditingOwner] = useState(null);
  const [isImportModalVisible, setIsImportModalVisible] = useState(false);
  const [importData, setImportData] = useState([]);
  const [importLoading, setImportLoading] = useState(false);
  const [form] = Form.useForm();
  const [customerServiceUsers, setCustomerServiceUsers] = useState([]);

  const fetchOwners = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/owners/');
      let filteredOwners = response.data;
      
      // 客服只能看到自己导入的业主
      if (isCustomerService) {
        // 这里假设业主数据中有创建者字段，实际需要根据后端实现调整
        // 暂时过滤为空，后续需要后端支持
        filteredOwners = response.data;
      }
      
      setOwners(filteredOwners);
      onOwnersUpdate(filteredOwners); // Notify parent component of the update
    } catch (error) {
      console.error('获取业主列表失败:', error.response?.data || error.message);
      message.error('获取业主列表失败');
    } finally {
      setLoading(false);
    }
  };

  // 获取客服用户列表
  const fetchCustomerServiceUsers = async () => {
    try {
      const response = await api.get('/api/users/');
      const csUsers = response.data.filter(user => user.role === 'customer_service');
      setCustomerServiceUsers(csUsers);
    } catch (error) {
      console.error('获取客服用户列表失败:', error.response?.data || error.message);
    }
  };

  useEffect(() => {
    fetchOwners();
    if (isAdmin || isManager) {
      fetchCustomerServiceUsers();
    }
  }, []);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (editingOwner) {
        await api.put(`/api/owners/${editingOwner.id}/`, values);
        message.success('业主信息更新成功');
      } else {
        await api.post('/api/owners/', values);
        message.success('业主添加成功');
      }
      setIsModalVisible(false);
      fetchOwners();
    } catch (error) {
      console.error('操作失败:', error.response?.data || error.message);
      message.error('操作失败');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/owners/${id}/`);
      message.success('业主删除成功');
      fetchOwners();
    } catch (error) {
      console.error('删除失败:', error.response?.data || error.message);
      message.error('删除失败');
    }
  };

  const handleFileUpload = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const json = XLSX.utils.sheet_to_json(worksheet, {
        header: ['name', 'phone', 'project', 'identity', 'room_number_alias', 'tags'],
        range: 1,
      });
      setImportData(json);
    };
    reader.readAsArrayBuffer(file);
    return false;
  };

  const handleBulkImport = async () => {
    if (importData.length === 0) {
      message.warning('没有可导入的数据或文件格式不正确');
      return;
    }
    setImportLoading(true);
    try {
      // 获取批量分配的客服ID
      const bulkAssignSelect = document.getElementById('bulk-assign-select');
      const assignedTo = bulkAssignSelect ? bulkAssignSelect.value : null;
      
      await api.post('/api/owners/bulk_import/', { 
        owners: importData,
        assigned_to: assignedTo 
      });
      message.success('业主导入成功！');
      setIsImportModalVisible(false);
      setImportData([]);
      fetchOwners();
    } catch (error) {
      console.error('导入失败:', error.response?.data || error.message);
      message.error('导入失败，请检查数据格式或联系管理员');
    } finally {
      setImportLoading(false);
    }
  };

  const columns = [
    { title: '姓名', dataIndex: 'name', key: 'name' },
    { title: '电话', dataIndex: 'phone', key: 'phone' },
    { title: '所属项目', dataIndex: 'project', key: 'project' },
    { title: '身份', dataIndex: 'identity', key: 'identity' },
    { title: '房号简称', dataIndex: 'room_number_alias', key: 'room_number_alias' },
    { title: '标签', dataIndex: 'tags', key: 'tags' },
    { title: '创建者', dataIndex: 'created_by_username', key: 'created_by_username' },
    { title: '分配给', dataIndex: 'assigned_to_username', key: 'assigned_to_username' },
    { title: '操作', key: 'action', render: (_, record) => (
        <Space size="middle">
          <Button onClick={() => { setEditingOwner(record); form.setFieldsValue(record); setIsModalVisible(true); }}>编辑</Button>
          <Button danger onClick={() => handleDelete(record.id)}>删除</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" onClick={() => { setEditingOwner(null); form.resetFields(); setIsModalVisible(true); }}>新增业主</Button>
        <Button icon={<UploadOutlined />} onClick={() => setIsImportModalVisible(true)}>导入业主</Button>
      </Space>
      <Table columns={columns} dataSource={owners} loading={loading} rowKey="id" />
      <Modal title={editingOwner ? '编辑业主' : '新增业主'} open={isModalVisible} onOk={handleOk} onCancel={() => setIsModalVisible(false)} destroyOnHidden>
        <Form form={form} layout="vertical" name="ownerForm">
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="phone" label="电话" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="project" label="所属项目"><Input /></Form.Item>
          <Form.Item name="identity" label="身份"><Input /></Form.Item>
          <Form.Item name="room_number_alias" label="房号简称" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="tags" label="标签"><Input placeholder="多个标签用逗号分隔" /></Form.Item>
          {(isAdmin || isManager) && (
            <Form.Item name="assigned_to" label="分配给">
              <Select allowClear placeholder="选择客服">
                {customerServiceUsers.map(user => (
                  <Option key={user.id} value={user.id}>{user.username}</Option>
                ))}
              </Select>
            </Form.Item>
          )}
        </Form>
      </Modal>
      <Modal
        title="导入业主"
        open={isImportModalVisible}
        onCancel={() => setIsImportModalVisible(false)}
        footer={[
          <Button key="back" onClick={() => setIsImportModalVisible(false)}>取消</Button>,
          <Button key="submit" type="primary" loading={importLoading} onClick={handleBulkImport} disabled={importData.length === 0}>确认导入</Button>,
        ]}
        width={800}
      >
        <p>请上传Excel文件，文件格式要求：第一行为表头（将被忽略），后续每行包含六列，分别为：<b>姓名、电话、所属项目、身份、房号简称、标签</b>。</p>
        {(isAdmin || isManager) && (
          <Form.Item label="批量分配给" style={{ marginBottom: 16 }}>
            <Select allowClear placeholder="选择客服" id="bulk-assign-select">
              {customerServiceUsers.map(user => (
                <Option key={user.id} value={user.id}>{user.username}</Option>
              ))}
            </Select>
          </Form.Item>
        )}
        <Upload beforeUpload={handleFileUpload} maxCount={1} accept=".xlsx, .xls" onRemove={() => setImportData([])}>
          <Button icon={<UploadOutlined />}>选择文件</Button>
        </Upload>
        {importData.length > 0 && <Table style={{ marginTop: 16 }} columns={columns.filter(c => c.key !== 'action')} dataSource={importData} rowKey={(r, i) => `${r.phone}-${i}`} pagination={{ pageSize: 5 }} size="small" bordered title={() => `预览${importData.length} 条数据`} />}
      </Modal>
    </div>
  );
};

const TaskManager = ({ owners, surveys, fetchSurveys }) => {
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
  
  const [targetKeys, setTargetKeys] = useState([]);
  const [filters, setFilters] = useState({ project: null, identity: null, tags: null, assignedTo: null });
  const [form] = Form.useForm();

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
    }
    setLoading(false);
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
  }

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

  // 监听分配给字段的变化，当选择客服时，只显示分配给该客服的业主
  const [selectedAssignedTo, setSelectedAssignedTo] = useState(null);
  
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
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at' },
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
            <Form.Item name="survey" label="选择问卷" rules={[{ required: true }]}><Select options={surveys.map(s => ({ label: s.name, value: s.id }))} onChange={() => fetchTasks()} /></Form.Item>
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

const OwnerTaskManagementPage = () => {
  const user = getCurrentUser();
  const isAdmin = user?.role === 'admin';
  const isManager = user?.role === 'manager';
  const isCustomerService = user?.role === 'customer_service';
  
  const [owners, setOwners] = useState([]);
  const [surveys, setSurveys] = useState([]);

  const fetchSurveysAndOwners = async () => {
    try {
        const [surveysRes, ownersRes] = await Promise.all([
            api.get('/api/surveys/'),
            api.get('/api/owners/')
        ]);
        setSurveys(surveysRes.data);
        setOwners(ownersRes.data);
    } catch (error) {
        console.error('获取问卷或业主列表失败:', error.response?.data || error.message);
        message.error('获取问卷或业主列表失败');
    }
  }

  useEffect(() => {
      fetchSurveysAndOwners();
  }, []);

  // 根据用户角色设置标签页
  const items = [
    { label: '业主管理', key: '1', children: <OwnerManager onOwnersUpdate={setOwners} /> },
  ];
  
  // 经理和管理员可以看到任务管理
  if (isAdmin || isManager) {
    items.push({ label: '任务管理', key: '2', children: <TaskManager owners={owners} surveys={surveys} fetchSurveys={fetchSurveysAndOwners} /> });
  }
  
  return <Tabs defaultActiveKey="1" items={items} />;
};

export default OwnerTaskManagementPage;
