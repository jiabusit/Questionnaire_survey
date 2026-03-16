
import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, message, Space, Upload, Select } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import api from '../api';
import * as XLSX from 'xlsx';
import { getCurrentUser } from '../api';

const { Option } = Select;

const OwnerManagementPage = () => {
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
      
      // 客服只能看到自己导入的业主和分配给自己的业主
      if (isCustomerService) {
        filteredOwners = response.data;
      }
      
      setOwners(filteredOwners);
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
      <h2>业主管理</h2>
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

export default OwnerManagementPage;
