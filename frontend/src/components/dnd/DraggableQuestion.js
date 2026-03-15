import React, { useRef } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { ItemTypes } from './ItemTypes';
import { Card, Form, Input, Checkbox, Button, Space, Radio, Rate, Tag } from 'antd';
import { DragOutlined, DeleteOutlined, CopyOutlined } from '@ant-design/icons';

const DraggableQuestion = ({ id, index, question, moveQuestion, updateQuestion, removeQuestion, copyQuestion, openSettings }) => {
  const ref = useRef(null);

  const [, drop] = useDrop({
    accept: ItemTypes.QUESTION,
    hover(item, monitor) {
      if (!ref.current || item.index === index) return;
      const dragIndex = item.index;
      const hoverIndex = index;
      const hoverBoundingRect = ref.current?.getBoundingClientRect();
      const hoverMiddleY = (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;
      const clientOffset = monitor.getClientOffset();
      const hoverClientY = clientOffset.y - hoverBoundingRect.top;
      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) return;
      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) return;
      moveQuestion(dragIndex, hoverIndex);
      item.index = hoverIndex;
    },
  });

  const [{ isDragging }, drag, preview] = useDrag({
    type: ItemTypes.QUESTION,
    item: { id, index },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  });

  drag(drop(ref));

  const handleFieldChange = (changedValues) => {
    updateQuestion(index, { ...question, ...changedValues });
  };

  const renderQuestionBody = () => {
    switch (question.question_type) {
      case 'star':
        return (
          <>
            <Rate count={question.star_config ? Object.keys(question.star_config).length : 5} disabled style={{ fontSize: 32 }} />
            <Button type="link" onClick={() => openSettings(index)} style={{ paddingLeft: 0 }}>编辑</Button>
            <div style={{ marginTop: '8px', color: '#888' }}>
              {question.star_config && Object.entries(question.star_config).map(([star, config]) => (
                (config.description || config.tags?.length > 0) && (
                  <div key={star} style={{ fontSize: '12px', marginBottom: '4px' }}>
                    <strong>{star}分:</strong> {config.description} 
                    {config.tags?.map(tag => <Tag key={tag} style={{ marginLeft: '4px' }}>{tag}</Tag>)}
                  </div>
                )
              ))}
            </div>
          </>
        );
      case 'single_choice':
        return (
          <Radio.Group disabled>
            {(question.choices || [{value: '选项1'}]).map((c, i) => (
              <Radio key={i} value={c.value}>{c.label || c.value}</Radio>
            ))}
          </Radio.Group>
        );
      case 'text':
        return <Input.TextArea placeholder={question.placeholder || '用户在此填写文本'} disabled />;
      default:
        return <p>未知题型</p>;
    }
  };

  return (
    <div ref={preview} style={{ opacity: isDragging ? 0.3 : 1 }}>
      <Card 
        ref={ref}
        style={{ marginBottom: 16, border: '1px solid #e8e8e8' }} 
        styles={{ body: { padding: '16px' } }}
        title={
          <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
            <Input 
              variant="borderless" 
              style={{ flex: 1, fontWeight: 500, paddingLeft: 0 }}
              value={question.question_text} 
              onChange={(e) => handleFieldChange({ question_text: e.target.value })}
            />
            <Space>
                <Button size="small" type="text" icon={<CopyOutlined />} onClick={() => copyQuestion(index)} />
                <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={() => removeQuestion(index)} />
                <Button ref={drag} size="small" type="text" icon={<DragOutlined style={{ cursor: 'move' }} />} />
            </Space>
          </div>
        }
      >
        {renderQuestionBody()}
        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #f0f0f0' }}>
          <Form onValuesChange={handleFieldChange} initialValues={question} layout="inline">
            <Form.Item name="is_required" valuePropName="checked">
              <Checkbox>是否必填</Checkbox>
            </Form.Item>
            <Form.Item name="placeholder" label="填写提示">
              <Input size="small" style={{ width: '150px' }} />
            </Form.Item>
            {/* Future: Add more settings like edit button */}
          </Form>
        </div>
      </Card>
    </div>
  );
};

export default DraggableQuestion;
