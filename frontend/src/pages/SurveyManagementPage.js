import React, { useState, useEffect } from 'react';
import { Table, Button, Space, message, Modal, Form, Input, Select } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../api';

const SurveyManagementPage = () => {
  const [surveys, setSurveys] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();

  const fetchSurveys = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/surveys/');
      setSurveys(response.data);
    } catch (error) {
      message.error('获取问卷列表失败');
      console.error('Error fetching surveys:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTemplates = async () => {
    try {
        const response = await api.get('/api/questiontemplates/');
        setTemplates(response.data);
      } catch (error) {
        message.error('获取问卷模板列表失败');
      }
  }

  useEffect(() => {
    fetchSurveys();
    fetchTemplates();
  }, []);

  const handleCreateSurvey = async () => {
    try {
      const values = await form.validateFields();
      await api.post('/api/surveys/create_from_template/', {
        name: values.name,
        template_id: values.templateId,
      });
      message.success('问卷创建成功');
      setIsModalVisible(false);
      fetchSurveys();
      form.resetFields();
    } catch (error) {
        message.error('问卷创建失败');
        console.error('Error creating survey:', error.response?.data || error.message);
    }
  };

  const handleDeleteSurvey = async (id) => {
    try {
      await api.delete(`/api/surveys/${id}/`);
      message.success(`问卷删除成功`);
      fetchSurveys();
    } catch (error) {
      message.error(`删除问卷失败`);
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id' },
    { title: '问卷名称', dataIndex: 'name', key: 'name' },
    { title: '来源模板', dataIndex: 'source_template_name', key: 'source_template_name' },
    { title: '问题数量', key: 'questions_count', render: (_, record) => record.questions?.length || 0 },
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
    { 
      title: '操作', 
      key: 'action', 
      render: (_, record) => (
        <Space size="middle">
          <Button icon={<DeleteOutlined />} danger onClick={() => handleDeleteSurvey(record.id)}>删除</Button>
        </Space>
      ), 
    },
  ];

  return (
    <div>
      <Button 
        type="primary" 
        icon={<PlusOutlined />} 
        onClick={() => setIsModalVisible(true)} 
        style={{ marginBottom: 16 }}
      >
        从模板新建问卷
      </Button>
      <Table columns={columns} dataSource={surveys} rowKey="id" loading={loading} />
      <Modal
        title="从模板新建问卷"
        open={isModalVisible}
        onOk={handleCreateSurvey}
        onCancel={() => setIsModalVisible(false)}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" name="surveyCreateForm">
          <Form.Item 
            name="name" 
            label="新问卷名称" 
            rules={[{ required: true, message: '请输入新问卷的名称' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item 
            name="templateId" 
            label="选择问卷模板"
            rules={[{ required: true, message: '请选择一个问卷模板' }]}
          >
            <Select 
                options={templates.map(t => ({ label: t.name, value: t.id }))} 
                placeholder="请选择一个模板作为快照来源"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SurveyManagementPage;
