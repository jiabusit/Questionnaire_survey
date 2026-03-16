import React, { useState, useEffect } from 'react';
import { Card, Tabs, DatePicker, Select, Button, Table, message, Spin, List, Typography } from 'antd';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '../api';

const { TabPane } = Tabs;
const { RangePicker } = DatePicker;
const { Option } = Select;
const { Title, Paragraph } = Typography;

const DataAnalysisReporting = () => {
  const [surveys, setSurveys] = useState([]);
  const [selectedSurvey, setSelectedSurvey] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [timeRange, setTimeRange] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [surveyData, setSurveyData] = useState([]);
  const [answerDetails, setAnswerDetails] = useState([]);

  // 加载问卷列表
  useEffect(() => {
    fetchSurveys();
  }, []);

  // 加载任务列表（当选择问卷后）
  useEffect(() => {
    if (selectedSurvey) {
      fetchTasks();
    }
  }, [selectedSurvey]);

  // 加载问卷列表
  const fetchSurveys = async () => {
    try {
      const response = await api.get('/api/surveys/');
      setSurveys(response.data);
    } catch (error) {
      message.error('获取问卷列表失败');
    }
  };

  // 加载任务列表
  const fetchTasks = async () => {
    if (!selectedSurvey) return;

    try {
      const response = await api.get(`/api/surveytasks/?survey=${selectedSurvey}`);
      setTasks(response.data);
    } catch (error) {
      message.error('获取任务列表失败');
    }
  };

  // 获取问卷统计数据
  const fetchStatistics = async () => {
    if (!selectedSurvey) return;

    setLoading(true);
    try {
      // 构建查询参数
      let queryParams = `survey=${selectedSurvey}`;
      if (selectedTask) {
        queryParams += `&task=${selectedTask}`;
      }
      if (timeRange) {
        queryParams += `&start_date=${timeRange[0].format('YYYY-MM-DD')}&end_date=${timeRange[1].format('YYYY-MM-DD')}`;
      }

      // 获取问卷邀请数据
      const invitationResponse = await api.get(`/api/surveyinvitations/?${queryParams}`);
      setSurveyData(invitationResponse.data);

      // 计算统计数据
      const total = invitationResponse.data.length;
      const completed = invitationResponse.data.filter(inv => inv.status === 'completed').length;
      const pending = invitationResponse.data.filter(inv => inv.status === 'pending').length;
      const in_progress = invitationResponse.data.filter(inv => inv.status === 'in_progress').length;
      const rejected = invitationResponse.data.filter(inv => inv.status === 'rejected').length;

      // 计算平均评分
      let totalRating = 0;
      let ratingCount = 0;
      invitationResponse.data.forEach(inv => {
        if (inv.answers) {
          Object.values(inv.answers).forEach(answer => {
            if (answer.rating) {
              try {
                totalRating += parseInt(answer.rating);
                ratingCount += 1;
              } catch (e) {
                // 忽略无效评分
              }
            }
          });
        }
      });

      const avgRating = ratingCount > 0 ? (totalRating / ratingCount).toFixed(2) : 0;

      setStatistics({
        total,
        completed,
        pending,
        in_progress,
        rejected,
        avg_rating: avgRating
      });

      // 获取答题详情
      fetchAnswerDetails(queryParams);
    } catch (error) {
      message.error('获取统计数据失败');
    } finally {
      setLoading(false);
    }
  };

  // 获取答题详情
  const fetchAnswerDetails = async (queryParams) => {
    try {
      const response = await api.get(`/api/surveyresponses/?${queryParams}`);
      setAnswerDetails(response.data);
    } catch (error) {
      message.error('获取答题详情失败');
    }
  };

  // 处理问卷选择
  const handleSurveyChange = (value) => {
    setSelectedSurvey(value);
    setSelectedTask(null); // 重置任务选择
  };

  // 处理任务选择
  const handleTaskChange = (value) => {
    setSelectedTask(value);
  };

  // 处理时间范围选择
  const handleTimeRangeChange = (dates) => {
    setTimeRange(dates);
  };

  // 处理查询
  const handleQuery = () => {
    fetchStatistics();
  };

  // 准备图表数据
  const getStatusChartData = () => {
    if (!statistics) return [];
    
    return [
      { name: '已完成', value: statistics.completed, color: '#52c41a' },
      { name: '待处理', value: statistics.pending, color: '#1890ff' },
      { name: '进行中', value: statistics.in_progress, color: '#faad14' },
      { name: '已拒绝', value: statistics.rejected, color: '#f5222d' },
    ];
  };

  // 准备评分数据
  const getRatingData = () => {
    if (!surveyData.length) return [];

    const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    
    surveyData.forEach(invitation => {
      if (invitation.answers) {
        Object.values(invitation.answers).forEach(answer => {
          if (answer.rating) {
            ratingCounts[answer.rating] = (ratingCounts[answer.rating] || 0) + 1;
          }
        });
      }
    });

    return Object.entries(ratingCounts).map(([rating, count]) => ({
      rating: `${rating}星`,
      count,
    }));
  };

  // 表格列配置
  const answerColumns = [
    {
      title: '业主姓名',
      dataIndex: 'owner_name',
      key: 'owner_name',
    },
    {
      title: '电话',
      dataIndex: 'owner_phone',
      key: 'owner_phone',
    },
    {
      title: '问题',
      dataIndex: 'question_text',
      key: 'question_text',
    },
    {
      title: '答案',
      dataIndex: 'answer',
      key: 'answer',
      render: (answer) => {
        if (typeof answer === 'object') {
          if (answer.rating) return `${answer.rating}星${answer.comment ? ` - ${answer.comment}` : ''}`;
          if (answer.choice) return answer.choice;
          if (answer.text) return answer.text;
        }
        return answer;
      },
    },
    {
      title: '完成时间',
      dataIndex: 'created_at',
      key: 'created_at',
    },
  ];

  return (
    <div>
      <Card title="数据分析与报告" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 250 }}>
            <label style={{ marginRight: 8 }}>选择问卷：</label>
            <Select
              style={{ width: '100%' }}
              placeholder="请选择问卷"
              onChange={handleSurveyChange}
              value={selectedSurvey}
            >
              {surveys.map(survey => (
                <Option key={survey.id} value={survey.id}>{survey.name}</Option>
              ))}
            </Select>
          </div>
          <div style={{ flex: 1, minWidth: 250 }}>
            <label style={{ marginRight: 8 }}>选择任务：</label>
            <Select
              style={{ width: '100%' }}
              placeholder="请选择任务"
              onChange={handleTaskChange}
              value={selectedTask}
              disabled={!selectedSurvey}
            >
              {tasks.map(task => (
                <Option key={task.id} value={task.id}>{task.name}</Option>
              ))}
            </Select>
          </div>
          <div style={{ flex: 1, minWidth: 250 }}>
            <label style={{ marginRight: 8 }}>时间范围：</label>
            <RangePicker style={{ width: '100%' }} onChange={handleTimeRangeChange} />
          </div>
          <Button type="primary" onClick={handleQuery} style={{ alignSelf: 'flex-end' }}>
            查询
          </Button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Spin size="large" />
          </div>
        ) : statistics ? (
          <div>
            <Tabs defaultActiveKey="overview">
              <TabPane tab="概览" key="overview">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
                  <Card>
                    <div style={{ fontSize: 24, fontWeight: 'bold', color: '#1890ff' }}>{statistics.total}</div>
                    <div style={{ color: '#666' }}>总邀请数</div>
                  </Card>
                  <Card>
                    <div style={{ fontSize: 24, fontWeight: 'bold', color: '#52c41a' }}>{statistics.completed}</div>
                    <div style={{ color: '#666' }}>已完成</div>
                  </Card>
                  <Card>
                    <div style={{ fontSize: 24, fontWeight: 'bold', color: '#faad14' }}>{Math.round((statistics.completed / statistics.total) * 100)}%</div>
                    <div style={{ color: '#666' }}>完成率</div>
                  </Card>
                  <Card>
                    <div style={{ fontSize: 24, fontWeight: 'bold', color: '#722ed1' }}>{statistics.avg_rating}</div>
                    <div style={{ color: '#666' }}>平均评分</div>
                  </Card>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
                  <Card title="状态分布">
                    <div style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={getStatusChartData()}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                            label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          >
                            {getStatusChartData().map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                  <Card title="评分分布">
                    <div style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={getRatingData()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="rating" />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="count" fill="#8884d8" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                </div>
              </TabPane>
              <TabPane tab="答题详情" key="details">
                <Table
                  dataSource={answerDetails}
                  columns={answerColumns}
                  rowKey="id"
                  pagination={{ pageSize: 10 }}
                />
              </TabPane>
              <TabPane tab="导出报告" key="export">
                <Card>
                  <p>点击下方按钮导出详细的调研报告：</p>
                  <Button type="primary" style={{ marginTop: 16 }}>
                    导出Excel报告
                  </Button>
                  <Button style={{ marginLeft: 16, marginTop: 16 }}>
                    导出PDF报告
                  </Button>
                </Card>
              </TabPane>
            </Tabs>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
            请选择问卷并点击查询按钮
          </div>
        )}
      </Card>
    </div>
  );
};

export default DataAnalysisReporting;