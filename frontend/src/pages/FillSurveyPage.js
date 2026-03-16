import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Form, Button, Card, message, Spin, Alert, Typography } from 'antd';
import api from '../api';
import StarRating from '../components/questions/StarRating';
import SingleChoice from '../components/questions/SingleChoice';
import TextArea from '../components/questions/TextArea';

const { Title, Paragraph } = Typography;

const questionComponentMap = {
    star: StarRating,
    single_choice: SingleChoice,
    text: TextArea,
};

const FillSurveyPage = () => {
    const { invitationId } = useParams();
    const navigate = useNavigate();
    const [survey, setSurvey] = useState(null);
    const [invitation, setInvitation] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [form] = Form.useForm();

    useEffect(() => {
        const fetchSurveyData = async () => {
            try {
                const invResponse = await api.get(`/api/surveyinvitations/${invitationId}/survey_questions/`);
                setInvitation(invResponse.data.invitation);
                setSurvey({
                    name: invResponse.data.survey_name,
                    questions: invResponse.data.questions
                });
                if (invResponse.data.invitation.status === 'completed') {
                    setError('这份问卷已经完成了，感谢您的参与。');
                }
            } catch (err) {
                setError('无法加载问卷，链接可能已失效或不存在。');
                message.error('加载问卷失败');
            } finally {
                setLoading(false);
            }
        };

        fetchSurveyData();
    }, [invitationId]);

    const onFinish = async (values) => {
        const formattedAnswers = {};
        for (const key in values) {
            const questionId = key.split('-')[1];
            formattedAnswers[questionId] = values[key];
        }

        try {
            await api.post(`/api/surveyresponses/submit_answers/`, {
                invitation_id: invitationId,
                answers: formattedAnswers,
            });
            message.success('问卷提交成功！感谢您的参与。');
            navigate('/thank-you');
        } catch (err) {
            message.error('提交失败，请稍后重试。');
        }
    };

    if (loading) {
        return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><Spin size="large" /></div>;
    }

    if (error) {
        return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><Alert message="错误" description={error} type="error" showIcon /></div>;
    }

    return (
        <div style={{ maxWidth: 800, margin: '40px auto', padding: '20px' }}>
            <Card>
                <Typography>
                    <Title>{survey?.name}</Title>
                    <Paragraph>尊敬的 {invitation?.owner_name}，您好！感谢您参与本次满意度调研。</Paragraph>
                </Typography>
                <Form form={form} layout="vertical" onFinish={onFinish}>
                    {survey?.questions.map((q, index) => {
                        const QuestionComponent = questionComponentMap[q.question_type];
                        return (
                            <Card key={q.id} title={`${index + 1}. ${q.question_text} ${q.is_required ? '' : '(选填)'}`}>
                                <Form.Item 
                                    name={`question-${q.id}`}
                                    rules={[{ required: q.is_required, message: '此题为必填项' }]}
                                >
                                    {QuestionComponent ? <QuestionComponent question={q} /> : <p>未知题型</p>}
                                </Form.Item>
                            </Card>
                        );
                    })}
                    <Form.Item style={{ marginTop: 24, textAlign: 'center' }}>
                        <Button type="primary" htmlType="submit" size="large">
                            提交问卷
                        </Button>
                    </Form.Item>
                </Form>
            </Card>
        </div>
    );
};

export default FillSurveyPage;
