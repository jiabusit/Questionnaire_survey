import React from 'react';
import { Input } from 'antd';

const TextArea = ({ question, value = {}, onChange }) => {
    const triggerChange = (changedValue) => {
        onChange?.({ ...value, ...changedValue });
    };

    const onTextChange = (e) => {
        triggerChange({ text: e.target.value });
    };

    return (
        <Input.TextArea 
            rows={4} 
            placeholder={question.placeholder || '请输入您的回答'}
            value={value.text}
            onChange={onTextChange}
        />
    );
};

export default TextArea;
