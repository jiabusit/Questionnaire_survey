import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Space, message, Modal, Form, Input, Card, Layout, Row, Col } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons'; // 引入预览图标
import axios from 'axios';
import { useDrop } from 'react-dnd';
import { ItemTypes } from '../components/dnd/ItemTypes';
import DraggableQuestion from '../components/dnd/DraggableQuestion';
import ToolboxItem from '../components/dnd/ToolboxItem';
import StarQuestionSettings from '../components/dnd/StarQuestionSettings';
import TemplatePreview from '../components/TemplatePreview'; // 引入预览组件
import { v4 as uuidv4 } from 'uuid';

const { Sider, Content } = Layout;

// ... (getNewQuestionDefaults, Toolbox, TemplateBuilder remain mostly the same) ...
const getNewQuestionDefaults = (type) => {
  const base = { id: uuidv4(), is_required: true, placeholder: '', question_type: type };
  switch (type) {
    case 'star':
      return { ...base, question_text: '评价题', enable_comment: true, star_config: { '1': { description: '', tags: [] }, '2': { description: '', tags: [] }, '3': { description: '', tags: [] }, '4': { description: '', tags: [] }, '5': { description: '', tags: [] } } };
    case 'single_choice':
      return { ...base, question_text: '单选题', choices: [{value: '选项1'}, {value: '选项2'}] };
    case 'text':
      return { ...base, question_text: '问答题' };
    default:
      return { ...base, question_text: '新问题' };
  }
};

const Toolbox = () => {
  const questionTypes = [
    { type: 'star', label: '评价题' },
    { type: 'single_choice', label: '单选题' },
    { type: 'text', label: '问答题' },
  ];
  return (
    <Card title="题目插件" size="small">
      {questionTypes.map(q => <ToolboxItem key={q.type} type={q.type} label={q.label} />)}
    </Card>
  );
};

const TemplateBuilder = ({ initialData, onSave, onCancel }) => {
  const [templateName, setTemplateName] = useState('');
  const [questions, setQuestions] = useState([]);
  const [editingQuestionIndex, setEditingQuestionIndex] = useState(null);

  useEffect(() => {
    setTemplateName(initialData?.name || '');
    setQuestions(initialData?.questions || []);
  }, [initialData]);

  const moveQuestion = useCallback((dragIndex, hoverIndex) => {
    setQuestions(prev => { const n = [...prev]; const [d] = n.splice(dragIndex, 1); n.splice(hoverIndex, 0, d); return n; });
  }, []);

  const addQuestion = useCallback((type) => {
    setQuestions(prev => [...prev, getNewQuestionDefaults(type)]);
  }, []);

  const updateQuestion = useCallback((index, updatedData) => {
    setQuestions(prev => prev.map((q, i) => (i === index ? { ...q, ...updatedData } : q)));
  }, []);

  const removeQuestion = useCallback((index) => {
    setQuestions(prev => prev.filter((_, i) => i !== index));
  }, []);

  const copyQuestion = useCallback((index) => {
    const newQ = { ...questions[index], id: uuidv4() };
    setQuestions(prev => { const n = [...prev]; n.splice(index + 1, 0, newQ); return n; });
  }, [questions]);

  const handleSave = () => {
    if (!templateName) return message.error('请输入模板名称！');
    onSave({ name: templateName, questions: questions.map((q, i) => ({ ...q, order: i })) });
  };

  const [{ canDrop, isOver }, drop] = useDrop(() => ({
    accept: [ItemTypes.TOOLBOX_ITEM, ItemTypes.QUESTION],
    drop: (item, monitor) => { if (monitor.getItemType() === ItemTypes.TOOLBOX_ITEM) addQuestion(item.type); },
    collect: (monitor) => ({ isOver: monitor.isOver(), canDrop: monitor.canDrop() }),
  }), [addQuestion]);

  return (
    <Layout style={{ background: '#fff' }}>
      <Sider width={200} style={{ background: '#fff', paddingRight: '16px' }}>
        <Toolbox />
      </Sider>
      <Content>
        <Form layout="vertical" style={{ marginBottom: '16px' }}>
          <Form.Item label="模板名称" required><Input value={templateName} onChange={(e) => setTemplateName(e.target.value)} /></Form.Item>
        </Form>
        <div ref={drop} style={{ minHeight: '50vh', padding: '16px', borderRadius: '2px', backgroundColor: (isOver && canDrop) ? '#e6f7ff' : '#fafafa', border: (isOver && canDrop) ? '1px dashed #91d5ff' : '1px dashed #d9d9d9', transition: 'all 0.3s' }}>
          {questions.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#999', paddingTop: '150px' }}><p>请从左侧拖拽题目插件至此区域</p></div>
          ) : (
            questions.map((q, i) => (
              <DraggableQuestion key={q.id} index={i} id={q.id} question={q} moveQuestion={moveQuestion} updateQuestion={updateQuestion} removeQuestion={removeQuestion} copyQuestion={copyQuestion} openSettings={setEditingQuestionIndex} />
            ))
          )}
        </div>
      </Content>
      <StarQuestionSettings 
        open={editingQuestionIndex !== null}
        onClose={() => setEditingQuestionIndex(null)}
        question={questions[editingQuestionIndex]}
        onSave={(updatedQuestion) => updateQuestion(editingQuestionIndex, updatedQuestion)}
      />
      <div style={{ position: 'absolute', bottom: 0, right: 0, width: '100%', padding: '10px 16px', background: '#fff', textAlign: 'right', borderTop: '1px solid #f0f0f0' }}>
        <Space><Button onClick={onCancel}>取消</Button><Button type="primary" onClick={handleSave}>保存模板</Button></Space>
      </div>
    </Layout>
  );
};

const QuestionTemplatePage = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [isPreviewModalVisible, setIsPreviewModalVisible] = useState(false); // State for preview modal
  const [previewingTemplate, setPreviewingTemplate] = useState(null); // State for template to preview

  const fetchTemplates = async () => {
    setLoading(true);
    try { const response = await axios.get('http://127.0.0.1:8000/api/questiontemplates/'); setTemplates(response.data); }
    catch (error) { message.error('获取问题模板列表失败'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTemplates(); }, []);

  const handleAdd = () => { setEditingTemplate(null); setIsModalVisible(true); };
  const handleEdit = (record) => { setEditingTemplate(record); setIsModalVisible(true); };
  const handlePreview = (record) => { setPreviewingTemplate(record); setIsPreviewModalVisible(true); }; // Function to open preview

  const handleDelete = async (record) => {
    try { await axios.delete(`http://127.0.0.1:8000/api/questiontemplates/${record.id}/`); message.success('模板删除成功'); fetchTemplates(); }
    catch (error) { message.error('删除模板失败'); }
  };

  const handleSaveTemplate = async (templateData) => {
    // ... (save logic remains the same)
    const { name, questions } = templateData;
    try {
      let templateId;
      if (editingTemplate) {
        const tr = await axios.put(`http://127.0.0.1:8000/api/questiontemplates/${editingTemplate.id}/`, { name });
        templateId = tr.data.id;
        const existingQs = editingTemplate.questions || [];
        await Promise.all(existingQs.map(q => axios.delete(`http://127.0.0.1:8000/api/templatequestions/${q.id}/`)));
      } else {
        const tr = await axios.post('http://127.0.0.1:8000/api/questiontemplates/', { name });
        templateId = tr.data.id;
      }
      await Promise.all(questions.map(q => axios.post('http://127.0.0.1:8000/api/templatequestions/', { ...q, template: templateId })));
      message.success('模板保存成功');
      setIsModalVisible(false);
      fetchTemplates();
    } catch (error) {
      message.error('保存模板失败');
      console.error('Save template error:', error.response?.data || error.message);
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id' },
    { title: '模板名称', dataIndex: 'name', key: 'name' },
    { title: '问题数量', key: 'questions_count', render: (_, record) => record.questions?.length || 0 },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at' },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button icon={<EyeOutlined />} onClick={() => handlePreview(record)}>预览</Button>
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
          <Button icon={<DeleteOutlined />} danger onClick={() => handleDelete(record)}>删除</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }}><Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>新建问卷模板</Button></Space>
      <Table columns={columns} dataSource={templates} rowKey="id" loading={loading} />
      {/* Edit/Create Modal */}
      <Modal title={editingTemplate ? '编辑问卷模板' : '新建问卷模板'} open={isModalVisible} onCancel={() => setIsModalVisible(false)} footer={null} width="80vw" style={{ top: 20 }} styles={{ body: { height: '85vh', overflowY: 'auto' } }} destroyOnHidden>
        <TemplateBuilder initialData={editingTemplate || {}} onSave={handleSaveTemplate} onCancel={() => setIsModalVisible(false)} />
      </Modal>
      {/* Preview Modal */}
      <Modal title="模板预览" open={isPreviewModalVisible} onCancel={() => setIsPreviewModalVisible(false)} footer={null} width="60vw" style={{ top: 40 }}>
        <TemplatePreview template={previewingTemplate} />
      </Modal>
    </div>
  );
};

export default QuestionTemplatePage;
