import React, { useState, useEffect } from 'react';
import { Drawer, Button, Checkbox, Input, Space, Tabs, Tag } from 'antd';
import { PlusOutlined } from '@ant-design/icons';

const StarQuestionSettings = ({ open, onClose, question, onSave }) => {
  const [config, setConfig] = useState({});
  const [enableComment, setEnableComment] = useState(true);
  const [newTagInputs, setNewTagInputs] = useState({});
  const [newTagValues, setNewTagValues] = useState({});

  useEffect(() => {
    if (question) {
      setConfig(question.star_config || {});
      setEnableComment(question.enable_comment !== false);
    }
  }, [question]);

  const handleDescriptionChange = (star, value) => {
    setConfig(prev => ({ ...prev, [star]: { ...prev[star], description: value } }));
  };

  const handleAddTag = (star) => {
    const newTag = newTagValues[star]?.trim();
    if (newTag && newTag.length <= 10 && !(config[star]?.tags || []).includes(newTag)) {
      const newTags = [...(config[star]?.tags || []), newTag];
      setConfig(prev => ({ ...prev, [star]: { ...(prev[star] || {}), tags: newTags } }));
    }
    // Always reset the input field, allowing for a new entry
    setNewTagValues(prev => ({ ...prev, [star]: '' }));
    setNewTagInputs(prev => ({ ...prev, [star]: false }));
  };

  const handleRemoveTag = (star, removedTag) => {
    const newTags = config[star].tags.filter(tag => tag !== removedTag);
    setConfig(prev => ({ ...prev, [star]: { ...prev[star], tags: newTags } }));
  };

  const handleSave = () => {
    onSave({ ...question, star_config: config, enable_comment: enableComment });
    onClose();
  };

  const tabItems = [1, 2, 3, 4, 5].map(star => ({
    key: String(star),
    label: `${star}分`,
    children: (
      <Space orientation="vertical" style={{ width: '100%' }}>
        <label>分值说明 (最多10个字)</label>
        <Input 
          value={config[star]?.description}
          onChange={(e) => handleDescriptionChange(String(star), e.target.value)}
          maxLength={10}
        />
        <label>选项设置 (最多10个选项，每个最多10个字)</label>
        <div>
          {(config[star]?.tags || []).map(tag => (
            <Tag key={tag} closable onClose={() => handleRemoveTag(String(star), tag)}>{tag}</Tag>
          ))}
        </div>
        {newTagInputs[star] ? (
          <Input
            type="text"
            size="small"
            style={{ width: 120 }}
            value={newTagValues[star] || ''}
            onChange={(e) => setNewTagValues(prev => ({...prev, [star]: e.target.value}))}
            onBlur={() => handleAddTag(String(star))}
            onPressEnter={() => handleAddTag(String(star))}
          />
        ) : (
          <Button 
            type="dashed" 
            size="small" 
            onClick={() => setNewTagInputs(prev => ({...prev, [star]: true}))} 
            icon={<PlusOutlined />}
            disabled={(config[star]?.tags?.length || 0) >= 10}
          >
            新增选项
          </Button>
        )}
      </Space>
    )
  }));

  if (!question) return null;

  return (
    <Drawer
      title="编辑评价题选项"
      size="large"
      onClose={onClose}
      open={open}
      footer={
        <div style={{ textAlign: 'right' }}>
          <Button onClick={onClose} style={{ marginRight: 8 }}>取消</Button>
          <Button onClick={handleSave} type="primary">确认</Button>
        </div>
      }
    >
      <Checkbox checked={enableComment} onChange={(e) => setEnableComment(e.target.checked)}>允许写评语</Checkbox>
      <Tabs defaultActiveKey="1" items={tabItems} />
    </Drawer>
  );
};

export default StarQuestionSettings;
