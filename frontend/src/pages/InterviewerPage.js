import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, Table, Button, Tag, Space, Modal, Form, Input, Select, Rate, Radio, message, Tabs, Badge, Empty, Divider, Descriptions } from 'antd';
import { PhoneOutlined, UserOutlined, CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined, DownloadOutlined, FileTextOutlined } from '@ant-design/icons';
import api from '../api';
import { getCurrentUser } from '../api';

const { Option } = Select;

// 通话结果选项
const CALL_RESULT_OPTIONS = [
  { value: 'connected', label: '已接通', color: 'green' },
  { value: 'not_answered', label: '未接', color: 'orange' },
  { value: 'wrong_number', label: '错号', color: 'red' },
  { value: 'empty_number', label: '空号', color: 'red' },
  { value: 'not_connected', label: '未接通', color: 'orange' },
];

// 状态映射
const STATUS_MAP = {
  'pending': { text: '未开始', color: 'default', icon: <ClockCircleOutlined /> },
  'in_progress': { text: '进行中', color: 'processing', icon: <PhoneOutlined /> },
  'completed': { text: '已完成', color: 'success', icon: <CheckCircleOutlined /> },
  'rejected': { text: '已拒绝', color: 'error', icon: <CloseCircleOutlined /> },
};

const InterviewerPage = () => {
  // 获取当前用户信息
  const user = getCurrentUser();
  const isAdmin = user?.role === 'admin';
  const isManager = user?.role === 'manager';
  const isCustomerService = user?.role === 'customer_service';
  
  // 状态管理
  const [tasks, setTasks] = useState([]); // 任务列表
  const [loading, setLoading] = useState(false); // 加载状态
  const [selectedTask, setSelectedTask] = useState(null); // 选中的任务
  const [invitations, setInvitations] = useState([]); // 邀请列表
  const [filteredInvitations, setFilteredInvitations] = useState([]); // 筛选后的邀请列表
  const [surveyData, setSurveyData] = useState(null); // 问卷数据
  const [isModalVisible, setIsModalVisible] = useState(false); // 弹窗可见性
  const [currentInvitation, setCurrentInvitation] = useState(null); // 当前邀请
  const [answers, setAnswers] = useState({}); // 问卷答案
  const [callResult, setCallResult] = useState(null); // 通话结果
  const [form] = Form.useForm(); // 表单实例
  const [activeTab, setActiveTab] = useState('tasks'); // 当前激活的标签
  const [surveyResponses, setSurveyResponses] = useState([]); // 问卷回答列表
  
  // 筛选条件
  const [filters, setFilters] = useState({
    status: null,
    phone_call_result: null,
    identity: null,
    tags: null
  });
  
  // 身份和标签选项
  const [identityOptions, setIdentityOptions] = useState([]); // 身份选项
  const [tagOptions, setTagOptions] = useState([]); // 标签选项

  // 获取任务列表
  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/surveytasks/');
      let filteredTasks = response.data;
      
      // 客服只能看到分配给自己的任务
      if (isCustomerService) {
        filteredTasks = response.data.filter(task => task.assigned_to === user.id);
      }
      
      setTasks(filteredTasks);
    } catch (error) {
      message.error('获取任务列表失败');
    } finally {
      setLoading(false);
    }
  };

  // 获取答题详情列表
  const fetchSurveyResponses = async () => {
    setLoading(true);
    try {
      console.log('开始获取答题详情');
      const response = await api.get('/api/surveyresponses/');
      console.log('答题详情API返回数据:', response.data);
      setSurveyResponses(response.data);
      console.log('答题详情设置成功:', response.data.length);
    } catch (error) {
      console.error('获取答题详情失败:', error);
      message.error('获取答题详情失败');
    } finally {
      setLoading(false);
      console.log('答题详情加载完成');
    }
  };

  // 导出答题详情
  const handleExportResponses = async () => {
    try {
      const response = await api.get('/api/surveytasks/export/', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `survey_responses_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      message.success('导出成功');
    } catch (error) {
      message.error('导出失败');
    }
  };
  
  // 操作记录状态
  const [operationRecords, setOperationRecords] = useState([]); // 操作记录列表
  const [loadingRecords, setLoadingRecords] = useState(false); // 操作记录加载状态
  
  // 获取操作记录（系统操作日志）
  const fetchOperationRecords = async () => {
    setLoadingRecords(true);
    try {
      console.log('开始获取操作记录');
      const response = await api.get('/api/logs/');
      console.log('操作记录API返回数据:', response.data);
      let records = response.data;
      
      // 只显示外呼调研相关的操作记录
      const outboundCallActions = ['start_call', 'update_call_result', 'submit_survey'];
      records = records.filter(record => outboundCallActions.includes(record.action_type));
      
      // 客服只能看到自己的操作记录
      if (isCustomerService && user && user.id) {
        records = records.filter(record => record.user_id === user.id);
        console.log('过滤后的操作记录:', records);
      }
      
      // 按创建时间倒序排序
      records.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      
      setOperationRecords(records);
      console.log('操作记录设置成功:', records.length);
    } catch (error) {
      console.error('获取操作记录失败:', error);
      message.error('获取操作记录失败');
    } finally {
      setLoadingRecords(false);
      console.log('操作记录加载完成');
    }
  };

  // 包装数据获取函数，避免依赖问题
  const fetchTasksMemo = useCallback(fetchTasks, []);
  const fetchSurveyResponsesMemo = useCallback(fetchSurveyResponses, []);
  const fetchOperationRecordsMemo = useCallback(fetchOperationRecords, [isCustomerService, user]);
  
  // 组件加载时获取数据
  useEffect(() => {
    fetchTasksMemo();
    fetchSurveyResponsesMemo();
  }, [fetchTasksMemo, fetchSurveyResponsesMemo]);
  
  // 切换到操作记录标签时获取数据
  useEffect(() => {
    if (activeTab === 'records') {
      fetchOperationRecords();
    }
  }, [activeTab]);

  // 选择任务后获取邀请列表
  const handleTaskSelect = async (task) => {
    setSelectedTask(task);
    try {
      // 获取任务的统计信息和邀请列表
      const [taskResponse, statResponse] = await Promise.all([
        api.get(`/api/surveytasks/${task.id}/`),
        api.get(`/api/surveytasks/${task.id}/statistics/`),
      ]);
      const invitationList = taskResponse.data.invitations || [];
      setInvitations(invitationList);
      setFilteredInvitations(invitationList);
      
      // 提取身份和标签选项
      const identities = new Set();
      const tags = new Set();
      
      invitationList.forEach(inv => {
        // 假设owner对象中包含identity和tags字段
        if (inv.owner?.identity) {
          identities.add(inv.owner.identity);
        }
        if (inv.owner?.tags) {
          inv.owner.tags.split(/[,，]/).forEach(tag => {
            if (tag.trim()) {
              tags.add(tag.trim());
            }
          });
        }
      });
      
      setIdentityOptions([...identities].map(id => ({ label: id, value: id })));
      setTagOptions([...tags].map(tag => ({ label: tag, value: tag })));
      
      // 重置筛选条件
      setFilters({
        status: null,
        phone_call_result: null,
        identity: null,
        tags: null
      });
    } catch (error) {
      message.error('获取任务详情失败');
    }
  };

  // 开始外呼 - 获取问卷题目
  const handleStartCall = async (invitation) => {
    setCurrentInvitation(invitation);
    setAnswers(invitation.answers || {});
    setCallResult(invitation.phone_call_result);
    
    try {
      const response = await api.get(`/api/surveyinvitations/${invitation.id}/survey_questions/`);
      console.log('问卷问题数据:', response.data.questions);
      setSurveyData(response.data);
      setIsModalVisible(true);
      
      // 记录开始外呼操作
      await api.post('/api/logs/', {
        action_type: 'start_call',
        owner: invitation.owner_name,
        task: invitation.task_name,
        survey: invitation.survey_name,
        status: invitation.status
      });
    } catch (error) {
      console.error('获取问卷题目失败:', error);
      message.error('获取问卷题目失败');
    }
  };

  // 更新通话结果
  const handleUpdateCallResult = async (result) => {
    setCallResult(result);
    try {
      if (!currentInvitation) {
        message.error('请先选择一个邀请');
        return;
      }
      await api.post(`/api/surveyinvitations/${currentInvitation.id}/update_call_result/`, {
        phone_call_result: result
      });
      message.success('通话结果已更新');
    } catch (error) {
      console.error('更新通话结果失败:', error);
      message.error('更新失败');
    }
  };

  // 保存答案
  const handleAnswerChange = (questionId, value, comment = null, selectedTags = null) => {
    setAnswers(prev => {
      // 如果是更新评分，清空之前的标签
      const isRatingChange = value !== undefined && prev[questionId]?.rating !== value;
      
      return {
        ...prev,
        [questionId]: { 
          ...prev[questionId], 
          ...(comment ? { comment } : {}), 
          ...(selectedTags !== null ? { selectedTags } : {}), 
          ...(isRatingChange ? { selectedTags: [] } : {}), // 评分改变时清空标签
          rating: value || prev[questionId]?.rating, 
          choice: value || prev[questionId]?.choice, 
          text: value || prev[questionId]?.text 
        }
      };
    });
  };

  // 提交答卷
  const handleSubmit = async () => {
    try {
      if (!currentInvitation) {
        message.error('请先选择一个邀请');
        return;
      }
      
      const status = callResult === 'connected' ? 'completed' : 'rejected';
      
      // 验证必填题目
      if (callResult === 'connected' && surveyData?.questions) {
        const requiredQuestions = surveyData.questions.filter(q => q.is_required);
        const missingQuestions = [];
        
        requiredQuestions.forEach(question => {
          const answer = answers[question.id];
          if (!answer) {
            missingQuestions.push(question.question_text);
          } else {
            // 检查不同类型的题目是否有有效答案
            switch (question.question_type) {
              case 'star':
                if (!answer.rating || answer.rating === 0) {
                  missingQuestions.push(question.question_text);
                }
                break;
              case 'single_choice':
                if (!answer.choice) {
                  missingQuestions.push(question.question_text);
                }
                break;
              case 'text':
                if (!answer.text || answer.text.trim() === '') {
                  missingQuestions.push(question.question_text);
                }
                break;
              default:
                break;
            }
          }
        });
        
        if (missingQuestions.length > 0) {
          message.error(`请填写以下必填题目：${missingQuestions.join('、')}`);
          return;
        }
      }
      
      console.log('提交答卷:', {
        invitationId: currentInvitation.id,
        status,
        answers,
        callResult
      });
      const response = await api.post(`/api/surveyinvitations/${currentInvitation.id}/submit/`, {
        status,
        answers
      });
      console.log('提交成功响应:', response.data);
      message.success('提交成功！');
      setIsModalVisible(false);
      handleTaskSelect(selectedTask); // 刷新列表
      
      // 记录提交操作
      await api.post('/api/logs/', {
        action_type: 'submit_survey',
        owner: currentInvitation.owner_name,
        task: currentInvitation.task_name,
        survey: currentInvitation.survey_name,
        status: status
      });
    } catch (error) {
      console.error('提交失败:', error.response?.data || error.message);
      message.error('提交失败: ' + (error.response?.data?.error || error.message));
    }
  };

  // 筛选邀请列表
  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    
    const filtered = invitations.filter(inv => {
      // 状态筛选
      if (newFilters.status && inv.status !== newFilters.status) {
        return false;
      }
      
      // 通话结果筛选
      if (newFilters.phone_call_result && inv.phone_call_result !== newFilters.phone_call_result) {
        return false;
      }
      
      // 身份筛选
      if (newFilters.identity && inv.owner?.identity !== newFilters.identity) {
        return false;
      }
      
      // 标签筛选
      if (newFilters.tags) {
        const invTags = inv.owner?.tags ? inv.owner.tags.split(/[,，]/).map(tag => tag.trim()) : [];
        if (!invTags.includes(newFilters.tags)) {
          return false;
        }
      }
      
      return true;
    });
    
    setFilteredInvitations(filtered);
  };

  // 渲染问题组件
  const renderQuestion = (question) => {
    const answer = answers[question.id] || {};
    
    switch (question.question_type) {
      case 'star':
        // 详细调试信息
        console.log('完整的问题对象:', question);
        console.log('star_config字段:', question.star_config);
        console.log('star_config类型:', typeof question.star_config);
        
        // 尝试从不同结构中获取tooltips
        let starTooltips = ['非常差', '较差', '一般', '满意', '非常满意'];
        
        // 检查question对象是否有star_config
        if (question && question.star_config) {
          // 情况1: star_config是对象且直接包含tooltips
          if (typeof question.star_config === 'object' && question.star_config.tooltips) {
            if (Array.isArray(question.star_config.tooltips)) {
              starTooltips = question.star_config.tooltips;
              console.log('情况1 - 直接使用tooltips:', starTooltips);
            }
          }
          // 情况2: star_config是字符串，尝试解析为JSON
          else if (typeof question.star_config === 'string') {
            try {
              const parsedConfig = JSON.parse(question.star_config);
              if (parsedConfig && parsedConfig.tooltips && Array.isArray(parsedConfig.tooltips)) {
                starTooltips = parsedConfig.tooltips;
                console.log('情况2 - 解析后的tooltips:', starTooltips);
              }
            } catch (e) {
              console.error('解析star_config失败:', e);
            }
          }
          // 情况3: star_config本身是数组
          else if (Array.isArray(question.star_config)) {
            starTooltips = question.star_config;
            console.log('情况3 - star_config是数组:', starTooltips);
          }
          // 情况4: star_config是对象，以数字为键（如{1: {...}, 2: {...}}）
          else if (typeof question.star_config === 'object') {
            // 详细查看star_config的结构
            console.log('star_config详细结构:', JSON.stringify(question.star_config, null, 2));
            
            // 尝试从数字键中提取选项
            const tooltipArray = [];
            for (let i = 1; i <= 5; i++) {
              console.log(`star_config[${i}]:`, question.star_config[i]);
              if (question.star_config[i]) {
                // 优先使用description作为分值说明
                if (question.star_config[i].description) {
                  tooltipArray.push(question.star_config[i].description);
                  console.log(`使用description属性作为分值说明: ${question.star_config[i].description}`);
                } else if (question.star_config[i].tags && Array.isArray(question.star_config[i].tags) && question.star_config[i].tags.length > 0) {
                  // 如果没有description，使用tags数组中的第一个标签
                  tooltipArray.push(question.star_config[i].tags[0]);
                  console.log(`使用tags数组的第一个元素作为分值说明: ${question.star_config[i].tags[0]}`);
                } else {
                  // 如果没有找到任何属性，使用默认值
                  tooltipArray.push(['非常差', '较差', '一般', '满意', '非常满意'][i-1]);
                  console.log(`使用默认值: ${['非常差', '较差', '一般', '满意', '非常满意'][i-1]}`);
                }
              } else {
                // 如果该键不存在，使用默认值
                tooltipArray.push(['非常差', '较差', '一般', '满意', '非常满意'][i-1]);
                console.log(`键不存在，使用默认值: ${['非常差', '较差', '一般', '满意', '非常满意'][i-1]}`);
              }
            }
            if (tooltipArray.length > 0) {
              starTooltips = tooltipArray;
              console.log('情况4 - 从数字键中提取tooltips:', starTooltips);
            }
          }
        }
        
        console.log('最终使用的tooltips:', starTooltips);
        
        return (
          <div key={question.id} style={{ marginBottom: 24 }}>
            <div style={{ marginBottom: 8 }}>
              <span style={{ color: 'red' }}>*</span> {question.question_text}
            </div>
            <Rate 
              value={answer.rating || 0} 
              onChange={(val) => handleAnswerChange(question.id, val)}
              tooltips={starTooltips}
            />
            
            {/* 标签选择 */}
            {question.star_config && answer.rating && question.star_config[answer.rating] && question.star_config[answer.rating].tags && question.star_config[answer.rating].tags.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <div style={{ marginBottom: 8, fontSize: 14 }}>选择标签：</div>
                <Space wrap>
                  {question.star_config[answer.rating].tags.map((tag, idx) => (
                    <Tag 
                      key={idx}
                      color={answer.selectedTags?.includes(tag) ? 'blue' : 'default'}
                      onClick={() => {
                        const currentTags = answer.selectedTags || [];
                        let newTags;
                        if (currentTags.includes(tag)) {
                          newTags = currentTags.filter(t => t !== tag);
                        } else {
                          newTags = [...currentTags, tag];
                        }
                        handleAnswerChange(question.id, answer.rating, answer.comment, newTags);
                      }}
                    >
                      {tag}
                    </Tag>
                  ))}
                </Space>
              </div>
            )}
            
            {question.enable_comment && (
              <Input 
                placeholder={question.placeholder || "请输入评语"}
                value={answer.comment || ''}
                onChange={(e) => handleAnswerChange(question.id, answer.rating, e.target.value, answer.selectedTags)}
                style={{ marginTop: 8 }}
              />
            )}
          </div>
        );
      case 'single_choice':
        console.log('单选问题选项:', question.choices);
        return (
          <div key={question.id} style={{ marginBottom: 24 }}>
            <div style={{ marginBottom: 8 }}>
              <span style={{ color: 'red' }}>*</span> {question.question_text}
            </div>
            <Radio.Group 
              value={answer.choice}
              onChange={(e) => handleAnswerChange(question.id, e.target.value)}
            >
              {question.choices && Array.isArray(question.choices) ? question.choices.map((choice, idx) => (
                <Radio key={idx} value={choice.value}>{choice.label || choice.value}</Radio>
              )) : (
                <div>无选项</div>
              )}
            </Radio.Group>
          </div>
        );
      case 'text':
        return (
          <div key={question.id} style={{ marginBottom: 24 }}>
            <div style={{ marginBottom: 8 }}>
              <span style={{ color: 'red' }}>*</span> {question.question_text}
            </div>
            <Input.TextArea 
              placeholder={question.placeholder || "请输入回答"}
              value={answer.text || ''}
              onChange={(e) => handleAnswerChange(question.id, e.target.value)}
              rows={3}
            />
          </div>
        );
      default:
        return null;
    }
  };

  // 邀请列表列定义
  const columns = [
    { 
      title: '业主', 
      dataIndex: 'owner_name', 
      key: 'owner_name',
      render: (text, record) => (
        <Space direction="vertical" size={0}>
          <span>{text}</span>
          <span style={{ color: '#888', fontSize: 12 }}>{record.owner_phone}</span>
          <span style={{ color: '#888', fontSize: 12 }}>{record.owner_room}</span>
          {record.owner?.identity && (
            <span style={{ color: '#888', fontSize: 12 }}>身份: {record.owner.identity}</span>
          )}
          {record.owner?.tags && (
            <span style={{ color: '#888', fontSize: 12 }}>标签: {record.owner.tags}</span>
          )}
        </Space>
      )
    },
    { 
      title: '状态', 
      dataIndex: 'status', 
      key: 'status',
      render: (status) => {
        const config = STATUS_MAP[status] || STATUS_MAP.pending;
        return <Tag color={config.color}>{config.text}</Tag>;
      }
    },
    { 
      title: '通话结果', 
      dataIndex: 'phone_call_result', 
      key: 'phone_call_result',
      render: (result) => {
        if (!result) return '-';
        const option = CALL_RESULT_OPTIONS.find(o => o.value === result);
        return option ? <Tag color={option.color}>{option.label}</Tag> : result;
      }
    },
    { 
      title: '拨打次数', 
      dataIndex: 'call_attempts', 
      key: 'call_attempts' 
    },
    {
      title: '问卷填写', 
      dataIndex: 'answers', 
      key: 'answers',
      render: (answers) => {
        if (!answers) return <Tag color="default">未填写</Tag>;
        return <Tag color="success">已填写</Tag>;
      }
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button 
          type="primary" 
          icon={<PhoneOutlined />}
          onClick={(e) => { e.stopPropagation(); handleStartCall(record); }}
          disabled={record.status === 'completed'}
        >
          {record.status === 'completed' ? '已完成' : '开始外呼'}
        </Button>
      )
    }
  ];

  // 任务卡片列表
  const taskCards = tasks.map(task => {
    const total = task.invitations?.length || 0;
    const completed = task.invitations?.filter(inv => inv.status === 'completed').length || 0;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    return (
      <Card 
        key={task.id}
        hoverable
        style={{ marginBottom: 16 }}
        onClick={() => handleTaskSelect(task)}
        title={task.name}
        extra={<Tag color={task.status === 'in_progress' ? 'processing' : 'default'}>{task.status === 'in_progress' ? '进行中' : task.status}</Tag>}
      >
        <div style={{ marginBottom: 8 }}>
          <Space>
            <span>问卷: {task.survey_name}</span>
            <span>执行人: {task.assigned_to_username || '未分配'}</span>
            <span>日期: {task.start_date} ~ {task.end_date}</span>
          </Space>
        </div>
        <div style={{ marginBottom: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span>完成进度: {progress}%</span>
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
      </Card>
    );
  });

  // 按问卷分组的答题详情
  const groupedBySurvey = useMemo(() => {
    const groups = {};
    surveyResponses.forEach(response => {
      const surveyId = response.survey.id;
      if (!groups[surveyId]) {
        groups[surveyId] = {
          id: surveyId,
          survey: response.survey,
          responses: []
        };
      }
      
      // 查找该问卷下是否已有该业主的记录
      let ownerResponse = groups[surveyId].responses.find(r => r.owner.id === response.owner.id);
      if (!ownerResponse) {
        ownerResponse = {
          owner: response.owner,
          invitation: response.invitation,
          created_at: response.created_at,
          questions: []
        };
        groups[surveyId].responses.push(ownerResponse);
      }
      
      ownerResponse.questions.push({
        question: response.question,
        answer: response.answer
      });
    });
    return Object.values(groups);
  }, [surveyResponses]);

  // 问卷列表列定义
  const surveyColumns = [
    {
      title: '问卷名称',
      dataIndex: 'survey',
      key: 'survey',
      render: (survey) => survey.name
    },
    {
      title: '答题人数',
      dataIndex: 'responses',
      key: 'responses',
      render: (responses) => responses.length
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button onClick={() => handleSurveySelect(record)}>查看答题记录</Button>
      )
    }
  ];
  
  // 答题记录列定义
  const responseColumns = [
    {
      title: '业主信息',
      dataIndex: 'owner',
      key: 'owner',
      render: (owner) => (
        <Space direction="vertical" size={0}>
          <span>{owner.name}</span>
          <span style={{ color: '#888', fontSize: 12 }}>{owner.phone}</span>
        </Space>
      )
    },
    {
      title: '项目名称',
      dataIndex: 'owner',
      key: 'project',
      render: (owner) => owner.project || '-'
    },
    {
      title: '业主房间',
      dataIndex: 'owner',
      key: 'room',
      render: (owner) => owner.room_number_alias
    },
    {
      title: '问题数量',
      dataIndex: 'questions',
      key: 'questions',
      render: (questions) => questions.length
    },
    {
      title: '提交时间',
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
      title: '操作人员',
      dataIndex: 'invitation',
      key: 'operator',
      render: (invitation) => invitation.task_name || '-'
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button onClick={() => handleResponseSelect(record)}>查看详情</Button>
      )
    }
  ];

  // 侧边栏状态
  const [selectedInvitation, setSelectedInvitation] = useState(null);
  const [selectedResponse, setSelectedResponse] = useState(null);
  const [selectedSurvey, setSelectedSurvey] = useState(null);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [sidebarType, setSidebarType] = useState('invitation'); // 'invitation', 'response', or 'survey'
  const [previousSidebarType, setPreviousSidebarType] = useState(null); // 记录之前的侧边栏类型
  
  // 选择邀请查看详情
  const handleInvitationSelect = (invitation) => {
    setSelectedInvitation(invitation);
    setSelectedResponse(null);
    setSelectedSurvey(null);
    setSidebarType('invitation');
    setSidebarVisible(true);
  };
  
  // 选择答题记录查看详情
  const handleResponseSelect = (response) => {
    setPreviousSidebarType(sidebarType); // 记录之前的侧边栏类型
    setSelectedResponse(response);
    setSelectedInvitation(null);
    setSelectedSurvey(null);
    setSidebarType('response');
    setSidebarVisible(true);
  };
  
  // 选择问卷查看答题记录
  const handleSurveySelect = (survey) => {
    setSelectedSurvey(survey);
    setSelectedInvitation(null);
    setSelectedResponse(null);
    setSidebarType('survey');
    setSidebarVisible(true);
  };
  
  // 关闭侧边栏
  const handleCloseSidebar = () => {
    setSidebarVisible(false);
    setTimeout(() => {
      if (sidebarType === 'response' && previousSidebarType === 'survey') {
        // 如果是从查看答题记录进入的详情，关闭后保持在查看答题记录状态
        setSelectedResponse(null);
        setSidebarType('survey'); // 保持侧边栏类型为survey
        // 保留selectedSurvey，不重置
      } else {
        // 其他情况，重置所有选择
        setSelectedInvitation(null);
        setSelectedResponse(null);
        setSelectedSurvey(null);
      }
      setPreviousSidebarType(null); // 重置之前的侧边栏类型
    }, 300);
  };
  
  // 点击遮罩层关闭侧边栏
  const handleMaskClick = () => {
    handleCloseSidebar();
  };

  return (
    <div style={{ position: 'relative' }}>
      <h2>外呼调研</h2>
      
      <Tabs activeKey={activeTab} onChange={setActiveTab} style={{ marginBottom: 16 }}>
        <Tabs.TabPane tab="任务管理" key="tasks">
          {!selectedTask ? (
            // 任务列表
            <div>
              {loading ? <div>加载中...</div> : tasks.length === 0 ? <Empty description="暂无任务" /> : taskCards}
            </div>
          ) : (
            // 任务详情 + 邀请列表
            <div style={{ display: 'flex', gap: 16 }}>
              <div style={{ flex: 1 }}>
                <Button onClick={() => { setSelectedTask(null); setInvitations([]); setSidebarVisible(false); setSelectedInvitation(null); setSelectedResponse(null); }} style={{ marginBottom: 16 }}>
                  ← 返回任务列表
                </Button>
                
                <Card title={`任务: ${selectedTask.name}`} style={{ marginBottom: 16 }}>
                  <Space size="large">
                    <div>问卷: <strong>{selectedTask.survey_name}</strong></div>
                    <div>执行人: <strong>{selectedTask.assigned_to_username || '未分配'}</strong></div>
                    <div>时间: <strong>{selectedTask.start_date} ~ {selectedTask.end_date}</strong></div>
                  </Space>
                </Card>
                
                {/* 筛选控件 */}
                <Card title="筛选条件" style={{ marginBottom: 16 }}>
                  <Space size="large">
                    <div>
                      <span style={{ marginRight: 8 }}>状态:</span>
                      <Select 
                        allowClear 
                        style={{ width: 120 }} 
                        value={filters.status}
                        onChange={(value) => handleFilterChange('status', value)}
                        options={[
                          { label: '未开始', value: 'pending' },
                          { label: '进行中', value: 'in_progress' },
                          { label: '已完成', value: 'completed' },
                          { label: '已拒绝', value: 'rejected' }
                        ]}
                      />
                    </div>
                    <div>
                      <span style={{ marginRight: 8 }}>通话结果:</span>
                      <Select 
                        allowClear 
                        style={{ width: 120 }} 
                        value={filters.phone_call_result}
                        onChange={(value) => handleFilterChange('phone_call_result', value)}
                        options={CALL_RESULT_OPTIONS.map(opt => ({ label: opt.label, value: opt.value }))}
                      />
                    </div>
                    <div>
                      <span style={{ marginRight: 8 }}>身份:</span>
                      <Select 
                        allowClear 
                        style={{ width: 120 }} 
                        value={filters.identity}
                        onChange={(value) => handleFilterChange('identity', value)}
                        options={identityOptions}
                      />
                    </div>
                    <div>
                      <span style={{ marginRight: 8 }}>标签:</span>
                      <Select 
                        allowClear 
                        style={{ width: 120 }} 
                        value={filters.tags}
                        onChange={(value) => handleFilterChange('tags', value)}
                        options={tagOptions}
                      />
                    </div>
                  </Space>
                </Card>
                
                <Table 
                  columns={columns} 
                  dataSource={filteredInvitations} 
                  rowKey="id"
                  loading={loading}
                  onRow={(record) => ({
                    onClick: () => handleInvitationSelect(record),
                  })}
                />
              </div>
              
              {/* 遮罩层 */}
              {sidebarVisible && (
                <div 
                  style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0, 0, 0, 0.5)',
                    zIndex: 999,
                    transition: 'opacity 0.3s ease'
                  }}
                  onClick={handleMaskClick}
                />
              )}
              
              {/* 侧边栏 */}
              {sidebarVisible && (selectedInvitation || selectedResponse) && (
                <div style={{
                  position: 'fixed',
                  right: 0,
                  top: 0,
                  width: 450,
                  height: '100vh',
                  backgroundColor: '#fff',
                  boxShadow: '-4px 0 12px rgba(0, 0, 0, 0.2)',
                  zIndex: 1000,
                  padding: 24,
                  overflowY: 'auto',
                  transition: 'transform 0.3s ease',
                  transform: 'translateX(0)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                    <h3>{sidebarType === 'invitation' ? '问卷答案详情' : '答题记录详情'}</h3>
                    <Button onClick={handleCloseSidebar}>关闭</Button>
                  </div>
                  
                  {sidebarType === 'invitation' && selectedInvitation && (
                    <>
                      <Card size="small" style={{ marginBottom: 16, background: '#f5f5f5' }}>
                        <Space direction="vertical">
                          <div>业主: <strong>{selectedInvitation.owner_name}</strong></div>
                          <div>电话: {selectedInvitation.owner_phone}</div>
                          <div>房号: {selectedInvitation.owner_room}</div>
                          <div>状态: <Tag color={STATUS_MAP[selectedInvitation.status]?.color}>{STATUS_MAP[selectedInvitation.status]?.text}</Tag></div>
                          <div>通话结果: {selectedInvitation.phone_call_result ? (
                            <Tag color={CALL_RESULT_OPTIONS.find(o => o.value === selectedInvitation.phone_call_result)?.color}>
                              {CALL_RESULT_OPTIONS.find(o => o.value === selectedInvitation.phone_call_result)?.label}
                            </Tag>
                          ) : '-'}</div>
                          <div>拨打次数: {selectedInvitation.call_attempts || 0}</div>
                        </Space>
                      </Card>
                      
                      <div>
                        <h4 style={{ marginBottom: 16 }}>问卷答案</h4>
                        {selectedInvitation.answers ? (
                          <div style={{ backgroundColor: '#f9f9f9', padding: 16, borderRadius: 4 }}>
                            {Object.entries(selectedInvitation.answers).map(([questionId, answer], index) => {
                              // 查找对应的问题
                              const question = surveyData?.questions?.find(q => q.id === parseInt(questionId));
                              
                              // 对于单选问题，将值映射为标签
                              let displayChoice = answer.choice;
                              if (question && question.question_type === 'single_choice' && question.choices) {
                                const choice = question.choices.find(c => c.value === answer.choice);
                                if (choice) {
                                  displayChoice = choice.label || choice.value;
                                }
                              }
                              
                              return (
                                <div key={questionId} style={{ marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid #e8e8e8' }}>
                                  <div style={{ marginBottom: 8, fontWeight: 'bold' }}>{question?.question_text || `问题 ${index + 1}`}</div>
                                  <div style={{ marginBottom: 8 }}>
                                    {typeof answer === 'object' ? (
                                      <>
                                        {answer.rating && <div>评分: {answer.rating}星</div>}
                                      {answer.choice && <div>选择: {displayChoice}</div>}
                                      {answer.text && <div>回答: {answer.text}</div>}
                                      {answer.comment && <div>评语: {answer.comment}</div>}
                                      {answer.selectedTags && answer.selectedTags.length > 0 && (
                                        <div>标签: {answer.selectedTags.join(', ')}</div>
                                      )}
                                      </>
                                    ) : (
                                      <div>回答: {answer}</div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div style={{ textAlign: 'center', padding: 24, color: '#888' }}>
                            无答案
                          </div>
                        )}
                      </div>
                    </>
                  )}
                  
                  {sidebarType === 'response' && selectedResponse && (
                    <>
                      <Card size="small" style={{ marginBottom: 16, background: '#f5f5f5' }}>
                        <Space direction="vertical">
                          <div>业主: <strong>{selectedResponse.owner.name}</strong></div>
                          <div>电话: {selectedResponse.owner.phone}</div>
                          <div>房号: {selectedResponse.owner.room_number_alias}</div>
                          <div>问卷: {selectedResponse.survey.name}</div>
                          <div>提交时间: {selectedResponse.created_at}</div>
                        </Space>
                      </Card>
                      
                      <div>
                        <h4 style={{ marginBottom: 16 }}>答题详情</h4>
                        <div style={{ backgroundColor: '#f9f9f9', padding: 16, borderRadius: 4 }}>
                          <div style={{ marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid #e8e8e8' }}>
                            <div style={{ marginBottom: 8, fontWeight: 'bold' }}>问题</div>
                            <div style={{ marginBottom: 8 }}>{selectedResponse.question.question_text}</div>
                            
                            <div style={{ marginBottom: 8, fontWeight: 'bold' }}>答案</div>
                            <div>
                              {typeof selectedResponse.answer === 'object' ? (
                                <>
                                  {selectedResponse.answer.rating && <div>评分: {selectedResponse.answer.rating}星</div>}
                                  {selectedResponse.answer.choice && (
                                    <div>
                                      选择: 
                                      {selectedResponse.question.question_type === 'single_choice' && selectedResponse.question.choices ? (
                                        selectedResponse.question.choices.find(c => c.value === selectedResponse.answer.choice)?.label || selectedResponse.answer.choice
                                      ) : (
                                        selectedResponse.answer.choice
                                      )}
                                    </div>
                                  )}
                                  {selectedResponse.answer.text && <div>回答: {selectedResponse.answer.text}</div>}
                                  {selectedResponse.answer.comment && <div>评语: {selectedResponse.answer.comment}</div>}
                                  {selectedResponse.answer.selectedTags && selectedResponse.answer.selectedTags.length > 0 && (
                                    <div>标签: {selectedResponse.answer.selectedTags.join(', ')}</div>
                                  )}
                                </>
                              ) : (
                                <div>回答: {selectedResponse.answer}</div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </Tabs.TabPane>
        
        <Tabs.TabPane tab="答题详情" key="responses">
          <Card>
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>问卷列表</h3>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />} 
                onClick={handleExportResponses}
              >
                导出答题详情
              </Button>
            </div>
            
            <Button 
              icon={<FileTextOutlined />} 
              onClick={fetchSurveyResponses}
              style={{ marginBottom: 16 }}
            >
              刷新答题详情
            </Button>
            
            <div style={{ display: 'flex', gap: 16 }}>
              <div style={{ flex: 1 }}>
                <Table 
                  columns={surveyColumns} 
                  dataSource={groupedBySurvey} 
                  rowKey="id"
                  loading={loading}
                  pagination={{ pageSize: 20 }}
                />
              </div>
            </div>
            
            {/* 遮罩层 */}
            {sidebarVisible && (
              <div 
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: 'rgba(0, 0, 0, 0.5)',
                  zIndex: 999,
                  transition: 'opacity 0.3s ease'
                }}
                onClick={handleMaskClick}
              />
            )}
            
            {/* 侧边栏 */}
            {sidebarVisible && (selectedResponse) && (
              <div style={{
                position: 'fixed',
                right: 0,
                top: 0,
                width: 800,
                height: '100vh',
                backgroundColor: '#fff',
                boxShadow: '-4px 0 12px rgba(0, 0, 0, 0.2)',
                zIndex: 1000,
                padding: 24,
                overflowY: 'auto',
                transition: 'transform 0.3s ease',
                transform: 'translateX(0)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                  <h3>问卷回答详情</h3>
                  <Button onClick={handleCloseSidebar}>关闭</Button>
                </div>
                
                <Card size="small" style={{ marginBottom: 16, background: '#f5f5f5' }}>
                  <Space direction="vertical">
                    <div>业主: <strong>{selectedResponse.owner.name}</strong></div>
                    <div>电话: {selectedResponse.owner.phone}</div>
                    <div>房号: {selectedResponse.owner.room_number_alias}</div>
                    <div>问卷: {selectedResponse.survey?.name || '未知'}</div>
                    <div>提交时间: {selectedResponse.created_at}</div>
                    <div>问题数量: {selectedResponse.questions.length}</div>
                  </Space>
                </Card>
                
                <div>
                  <h4 style={{ marginBottom: 16 }}>答题详情（宽表形式）</h4>
                  <div style={{ overflowX: 'auto' }}>
                    <Table 
                      columns={[
                        {
                          title: '问题',
                          dataIndex: 'question',
                          key: 'question',
                          render: (question) => question.question_text
                        },
                        {
                          title: '答案',
                          dataIndex: 'answer',
                          key: 'answer',
                          render: (answer, record) => {
                            if (typeof answer === 'object') {
                              if (answer.rating) {
                                let result = `${answer.rating}星`;
                                if (answer.selectedTags && answer.selectedTags.length > 0) {
                                  result += ` (${answer.selectedTags.join(', ')})`;
                                }
                                return result;
                              }
                              if (answer.choice) {
                                // 对于单选问题，将值映射为标签
                                if (record.question.question_type === 'single_choice' && record.question.choices) {
                                  const choice = record.question.choices.find(c => c.value === answer.choice);
                                  if (choice) {
                                    return choice.label || choice.value;
                                  }
                                }
                                return answer.choice;
                              }
                              if (answer.text) return answer.text;
                              if (answer.comment) return answer.comment;
                            }
                            return answer;
                          }
                        }
                      ]} 
                      dataSource={selectedResponse.questions} 
                      rowKey={(record) => record.question.id}
                    />
                  </div>
                </div>
              </div>
            )}
            
            {/* 问卷答题记录侧边栏 */}
            {sidebarVisible && (selectedSurvey) && (
              <div style={{
                position: 'fixed',
                right: 0,
                top: 0,
                width: 800,
                height: '100vh',
                backgroundColor: '#fff',
                boxShadow: '-4px 0 12px rgba(0, 0, 0, 0.2)',
                zIndex: 1000,
                padding: 24,
                overflowY: 'auto',
                transition: 'transform 0.3s ease',
                transform: 'translateX(0)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                  <h3>{selectedSurvey.survey.name} - 答题记录</h3>
                  <Button onClick={handleCloseSidebar}>关闭</Button>
                </div>
                
                <Card size="small" style={{ marginBottom: 16, background: '#f5f5f5' }}>
                  <Space direction="vertical">
                    <div>问卷: <strong>{selectedSurvey.survey.name}</strong></div>
                    <div>答题人数: {selectedSurvey.responses.length}</div>
                  </Space>
                </Card>
                
                <Table 
                  columns={responseColumns} 
                  dataSource={selectedSurvey.responses} 
                  rowKey={(record) => record.owner.id}
                  pagination={{ pageSize: 10 }}
                />
              </div>
            )}
          </Card>
        </Tabs.TabPane>
        
        <Tabs.TabPane tab="通话记录" key="records">
          <Card>
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>通话记录</h3>
              <Button 
                icon={<FileTextOutlined />} 
                onClick={fetchOperationRecords}
              >
                刷新记录
              </Button>
            </div>
            
            <Table 
              columns={[
                {
                  title: '操作时间',
                  dataIndex: 'timestamp',
                  key: 'timestamp',
                  render: (timestamp) => {
                    if (!timestamp) return '-';
                    // 转换为北京时间
                    const date = new Date(timestamp);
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
                  title: '操作类型',
                  dataIndex: 'action_type',
                  key: 'action_type'
                },
                {
                  title: '业主',
                  dataIndex: 'owner',
                  key: 'owner',
                  render: (owner) => owner || '-'
                },
                {
                  title: '任务',
                  dataIndex: 'task',
                  key: 'task',
                  render: (task) => task || '-'
                },
                {
                  title: '问卷',
                  dataIndex: 'survey',
                  key: 'survey',
                  render: (survey) => survey || '-'
                },
                {
                  title: '提交状态',
                  dataIndex: 'status',
                  key: 'status',
                  render: (status) => status || '-'
                },
                {
                  title: '操作人',
                  dataIndex: 'user',
                  key: 'user',
                  render: (user) => user || '系统'
                }
              ]} 
              dataSource={operationRecords} 
              rowKey="id"
              loading={loadingRecords}
              pagination={{ pageSize: 20 }}
            />
          </Card>
        </Tabs.TabPane>
        

      </Tabs>

      {/* 外呼填写弹窗 */}
      <Modal
        title={currentInvitation ? `${currentInvitation.owner_name} - ${surveyData?.survey_name}` : '填写问卷'}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        width={700}
        footer={[
          <Button key="submit" type="primary" onClick={handleSubmit}>
            提交完成
          </Button>
        ]}
      >
        {surveyData && (
          <div>
            {/* 业主信息 */}
            <Card size="small" style={{ marginBottom: 16, background: '#f5f5f5' }}>
              <Space>
                <UserOutlined /> 
                <strong>{surveyData.owner.name}</strong> 
                <span>{surveyData.owner.phone}</span>
                <span>房号: {surveyData.owner.room_number_alias}</span>
              </Space>
            </Card>
            
            {/* 通话结果选择 */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ marginBottom: 8, fontWeight: 'bold' }}>通话结果 *</div>
              <Radio.Group 
                value={callResult} 
                onChange={(e) => handleUpdateCallResult(e.target.value)}
              >
                {CALL_RESULT_OPTIONS.map(opt => (
                  <Radio.Button key={opt.value} value={opt.value}>
                    {opt.label}
                  </Radio.Button>
                ))}
              </Radio.Group>
            </div>
            
            {/* 问题列表 */}
            {callResult === 'connected' ? (
              <div>
                <h4 style={{ marginBottom: 16 }}>问卷题目</h4>
                {surveyData.questions.map(q => renderQuestion(q))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: 24, color: '#888' }}>
                {callResult ? '非接通状态无需填写问卷，点击提交完成' : '请先选择通话结果'}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default InterviewerPage;
