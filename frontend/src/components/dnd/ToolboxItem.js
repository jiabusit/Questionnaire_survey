import React from 'react';
import { useDrag } from 'react-dnd';
import { ItemTypes } from './ItemTypes';
import { Button } from 'antd';

const ToolboxItem = ({ type, label }) => {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: ItemTypes.TOOLBOX_ITEM,
    item: { type }, // 当拖拽开始时，传递问题类型
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  return (
    <div ref={drag} style={{ opacity: isDragging ? 0.5 : 1, cursor: 'move', marginBottom: '8px' }}>
      <Button style={{ width: '100%' }}>
        {label}
      </Button>
    </div>
  );
};

export default ToolboxItem;
