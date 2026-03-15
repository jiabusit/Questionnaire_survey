import React, { useState, useEffect, useMemo } from 'react';
import { Table, Button, Modal, Form, Input, message, Space, Tabs, Upload, Select, DatePicker, Transfer, Tag, Row, Col } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import axios from 'axios';
import * as XLSX from 'xlsx';
import dayjs from 'dayjs';

const OwnerManager = ({ onOwnersUpdate }) => {
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingOwner, setEditingOwner] = useState(null);
  const [isImportModalVisible, setIsImportModalVisible] = useState(false);
  const [importData, setImportData] = useState([]);
  const [importLoading, setImportLoading] = useState(false);
  const [form] = Form.useForm();

  const fetchOwners = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://127.0.0.1:8000/api/owners/');
      setOwners(response.data);
      onOwnersUpdate(response.data); // Notify parent component of the update
    } catch (error) {
      message.error('获取业主列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOwners();
  }, []);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      if (editingOwner) {
        await axios.put(`http://127.0.0.1:8000/api/owners/${editingOwner.id}/`, values);
        message.success('业主信息更新成功');
      } else {
        await axios.post('http://127.0.0.1:8000/api/owners/', values);
        message.success('业主添加成功');
      }
      setIsModalVisible(false);
      fetchOwners();
    } catch (error) {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://127.0.0.1:8000/api/owners/${id}/`);
      message.success('业主删除成功');
      fetchOwners();
    } catch (error) {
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
      await axios.post('http://127.0.0.1:8000/api/owners/bulk_import/', { owners: importData });
      message.success('业主导入成功！');
      setIsImportModalVisible(false);
      setImportData([]);
      fetchOwners();
    } catch (error) {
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
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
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
        <Upload beforeUpload={handleFileUpload} maxCount={1} accept=".xlsx, .xls" onRemove={() => setImportData([])}>
          <Button icon={<UploadOutlined />}>选择文件</Button>
        </Upload>
        {importData.length > 0 && <Table style={{ marginTop: 16 }} columns={columns.filter(c => c.key !== 'action')} dataSource={importData} rowKey={(r, i) => `${r.phone}-${i}`} pagination={{ pageSize: 5 }} size="small" bordered title={() => `预览到 ${importData.length} 条数据`} />}
      </Modal>
    </div>
  );
};

const TaskManager = ({ owners, surveys, fetchSurveys }) => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isTaskModalVisible, setIsTaskModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
  const [viewingTask, setViewingTask] = useState(null);
  
  const [targetKeys, setTargetKeys] = useState([]);
  const [filters, setFilters] = useState({ project: null, identity: null, tags: null });
  const [form] = Form.useForm();

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://127.0.0.1:8000/api/surveytasks/');
      setTasks(response.data);
    } catch (error) {
      message.error('获取任务列表失败');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleEditTask = (task) => {
    setEditingTask(task);
    form.setFieldsValue({
        name: task.name,
        survey: task.survey,
        dates: [dayjs(task.start_date), dayjs(task.end_date)],
    });
    setTargetKeys(task.invitations.map(inv => inv.owner.toString()));
    setIsTaskModalVisible(true);
  };

  const handleSaveTask = async () => {
    try {
        const values = await form.validateFields();
        const payload = {
            name: values.name,
            survey: values.survey,
            start_date: values.dates[0].format('YYYY-MM-DD'),
            end_date: values.dates[1].format('YYYY-MM-DD'),
            owner_ids: targetKeys,
        };

        if (editingTask) {
            await axios.put(`http://127.0.0.1:8000/api/surveytasks/${editingTask.id}/`, payload);
            message.success('任务更新成功');
        } else {
            await axios.post('http://127.0.0.1:8000/api/surveytasks/', payload);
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
          await axios.delete(`http://127.0.0.1:8000/api/surveytasks/${id}/`);
          message.success('任务删除成功');
          fetchTasks();
      } catch (error) {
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

  const filteredOwners = useMemo(() => {
    return owners.filter(o => {
        const projectMatch = !filters.project || o.project === filters.project;
        const identityMatch = !filters.identity || o.identity === filters.identity;
        const tagMatch = !filters.tags || o.tags?.split(/[,，]/).some(t => t.trim() === filters.tags);
        return projectMatch && identityMatch && tagMatch;
    }).map(o => ({ ...o, key: o.id.toString() }));
  }, [owners, filters]);

  const taskColumns = [
    { title: '任务名称', dataIndex: 'name', key: 'name' },
    { title: '所用问卷', dataIndex: 'survey_name', key: 'survey' },
    { title: '起止日期', key: 'dates', render: (_, r) => `${r.start_date} ~ ${r.end_date}` },
    { title: '已邀业主数', key: 'invitations', render: (_, r) => r.invitations?.length || 0 },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at' },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button onClick={() => { setViewingTask(record); setIsDetailModalVisible(true); }}>详情</Button>
          <Button onClick={() => handleEditTask(record)}>编辑</Button>
          <Button danger onClick={() => handleDeleteTask(record.id)}>删除</Button>
        </Space>
      ),
    },
  ];

  const invitationColumns = [
      { title: '业主姓名', dataIndex: 'owner_name', key: 'owner_name' },
      { title: '联系电话', dataIndex: 'owner_phone', key: 'owner_phone' },
      {
          title: '状态', dataIndex: 'status', key: 'status',
          render: status => <Tag color={status === 'completed' ? 'green' : (status === 'rejected' ? 'volcano' : 'geekblue')}>{status.toUpperCase()}</Tag>
      },
      { title: '完成时间', dataIndex: 'completed_at', key: 'completed_at' },
  ];

  return (
    <div>
      <Button type="primary" style={{ marginBottom: 16 }} onClick={() => { setEditingTask(null); form.resetFields(); setTargetKeys([]); setIsTaskModalVisible(true); }}>新建任务</Button>
      <Table columns={taskColumns} dataSource={tasks} loading={loading} rowKey="id" />
      <Modal title={editingTask ? '编辑任务' : '新建任务'} open={isTaskModalVisible} onOk={handleSaveTask} onCancel={() => setIsTaskModalVisible(false)} width={900} destroyOnHidden>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="任务名称" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="survey" label="选择问卷" rules={[{ required: true }]}><Select options={surveys.map(s => ({ label: s.name, value: s.id }))} /></Form.Item>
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
              onChange={setTargetKeys}
              render={item => item.name}
              styles={{ section: { width: 'calc(50% - 24px)', height: 300 } }}
              showSearch
              filterOption={(inputValue, item) => item.name.toLowerCase().indexOf(inputValue.toLowerCase()) !== -1 || item.phone.indexOf(inputValue) !== -1}
            />
          </Form.Item>
        </Form>
      </Modal>
      <Modal title={`任务详情: ${viewingTask?.name}`} open={isDetailModalVisible} onCancel={() => setIsDetailModalVisible(false)} footer={null} width={900}>
        {viewingTask && <Table columns={invitationColumns} dataSource={viewingTask.invitations} rowKey="id" pagination={false} />}
      </Modal>
    </div>
  );
};

const OwnerTaskManagementPage = () => {
  const [owners, setOwners] = useState([]);
  const [surveys, setSurveys] = useState([]);

  const fetchSurveysAndOwners = async () => {
    try {
        const [surveysRes, ownersRes] = await Promise.all([
            axios.get('http://127.0.0.1:8000/api/surveys/'),
            axios.get('http://127.0.0.1:8000/api/owners/')
        ]);
        setSurveys(surveysRes.data);
        setOwners(ownersRes.data);
    } catch (error) {
        message.error('获取问卷或业主列表失败');
    }
  }

  useEffect(() => {
      fetchSurveysAndOwners();
  }, []);

  const items = [
    { label: '业主管理', key: '1', children: <OwnerManager onOwnersUpdate={setOwners} /> },
    { label: '任务管理', key: '2', children: <TaskManager owners={owners} surveys={surveys} fetchSurveys={fetchSurveysAndOwners} /> },
  ];
  return <Tabs defaultActiveKey="1" items={items} />;
};

export default OwnerTaskManagementPage;
