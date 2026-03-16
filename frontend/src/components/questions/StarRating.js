import React, { useState } from 'react';
import { Rate, Input, Tag } from 'antd';

const StarRating = ({ question, value = {}, onChange }) => {
    const [rating, setRating] = useState(value.rating || 0);
    const [comment, setComment] = useState(value.comment || '');

    const triggerChange = (changedValue) => {
        onChange?.({ ...value, ...changedValue });
    };

    const handleRatingChange = (newRating) => {
        setRating(newRating);
        triggerChange({ rating: newRating });
    };

    const handleCommentChange = (e) => {
        setComment(e.target.value);
        triggerChange({ comment: e.target.value });
    };

    const selectedConfig = question.star_config?.[rating] || {};

    return (
        <div>
            <Rate value={rating} onChange={handleRatingChange} count={Object.keys(question.star_config || {}).length} />
            {rating > 0 && selectedConfig.description && <p style={{ marginTop: 8 }}>{selectedConfig.description}</p>}
            {rating > 0 && selectedConfig.tags?.length > 0 && (
                <div style={{ marginTop: 8 }}>
                    {selectedConfig.tags.map(tag => <Tag key={tag}>{tag}</Tag>)}
                </div>
            )}
            {question.enable_comment && (
                <Input.TextArea 
                    style={{ marginTop: 16 }} 
                    rows={3} 
                    placeholder={question.placeholder || '请输入您的评价'}
                    value={comment}
                    onChange={handleCommentChange}
                />
            )}
        </div>
    );
};

export default StarRating;
