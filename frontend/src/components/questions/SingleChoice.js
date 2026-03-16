import React from 'react';
import { Radio } from 'antd';

const SingleChoice = ({ question, value = {}, onChange }) => {

    const triggerChange = (changedValue) => {
        onChange?.({ ...value, ...changedValue });
    };

    const onRadioChange = (e) => {
        triggerChange({ choice: e.target.value });
    };

    return (
        <Radio.Group onChange={onRadioChange} value={value.choice}>
            <Radio.Group onChange={onRadioChange} value={value.choice}>
                {(question.choices || []).map((choice, index) => (
                    <Radio key={index} value={choice.value}>{choice.value}</Radio>
                ))}
            </Radio.Group>
        </Radio.Group>
    );
};

export default SingleChoice;
