import React from 'react';
import { Result, Button } from 'antd';
import { Link } from 'react-router-dom';

const ThankYouPage = () => (
    <Result
        status="success"
        title="问卷提交成功！"
        subTitle="感谢您的宝贵时间和反馈。"
        extra={[
            <Button type="primary" key="console">
                <Link to="/">返回首页</Link>
            </Button>,
        ]}
    />
);

export default ThankYouPage;
