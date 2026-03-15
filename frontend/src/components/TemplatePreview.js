import React, { useState } from 'react';
import { Card, Rate, Radio, Input, Tag, Typography } from 'antd';

const { Title, Text } = Typography;

const renderQuestionPreview = (question, tempAnswers, setTempAnswers) => {
  const handleAnswerChange = (questionId, value) => {
    setTempAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const renderStarQuestion = () => {
    const starValue = tempAnswers[question.id];
    const config = question.star_config?.[starValue] || {};
    return (
      <>
        <Rate 
          value={starValue}
          onChange={(value) => handleAnswerChange(question.id, value)} 
          count={question.star_config ? Object.keys(question.star_config).length : 5} 
        />
        {starValue && <Text style={{ marginLeft: 8, color: '#888' }}>{config.description}</Text>}
        {starValue && config.tags?.length > 0 && (
          <div style={{ marginTop: 8 }}>
            {config.tags.map(tag => <Tag key={tag}>{tag}</Tag>)}
          </div>
        )}
      </>
    );
  };

  switch (question.question_type) {
    case 'star':
      return renderStarQuestion();
    case 'single_choice':
      return (
        <Radio.Group 
          value={tempAnswers[question.id]}
          onChange={(e) => handleAnswerChange(question.id, e.target.value)}
        >
          {(question.choices || []).map((c, i) => (
            <Radio key={i} value={c.value}>{c.label || c.value}</Radio>
          ))}
        </Radio.Group>
      );
    case 'text':
      return (
        <Input.TextArea 
          placeholder={question.placeholder || '请输入您的回答'}
          value={tempAnswers[question.id]}
          onChange={(e) => handleAnswerChange(question.id, e.target.value)}
        />
      );
    default:
      return null;
  }
};

const TemplatePreview = ({ template }) => {
  const [tempAnswers, setTempAnswers] = useState({});

  if (!template) return null;

  return (
    <div style={{ padding: '24px', background: '#f5f5f5' }}>
      <Card>
        <Title level={3} style={{ textAlign: 'center' }}>{template.name}</Title>
        {(template.questions || []).sort((a, b) => a.order - b.order).map((q, index) => (
          <Card key={q.id} type="inner" style={{ marginBottom: 16 }}>
            <Title level={5}>{`${index + 1}. ${q.question_text}`}{q.is_required && <Text type="danger"> *</Text>}</Title>
            {renderQuestionPreview(q, tempAnswers, setTempAnswers)}
          </Card>
        ))}
      </Card>
    </div>
  );
};

export default TemplatePreview;
