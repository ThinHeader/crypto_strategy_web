import React, { useState } from 'react';
import { Form, Input, Button, Select, Modal, message } from 'antd';
import type { Strategy } from '../types';

interface StrategyFormProps {
  visible: boolean;
  initialValues?: Strategy | null;
  onCancel: () => void;
  onSubmit: (values: Partial<Strategy>) => Promise<void>;
}

export const StrategyForm: React.FC<StrategyFormProps> = ({
  visible,
  initialValues,
  onCancel,
  onSubmit,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values: Partial<Strategy>) => {
    setLoading(true);
    try {
      await onSubmit(values);
      form.resetFields();
    } catch (error) {
      message.error('表单提交失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={initialValues ? '编辑策略' : '创建策略'}
      open={visible}
      onCancel={onCancel}
      footer={null}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues || {}}
        onFinish={handleSubmit}
      >
        <Form.Item
          name="name"
          label="策略名称"
          rules={[{ required: true }]}
        >
          <Input />
        </Form.Item>
        <Form.Item
          name="symbol"
          label="交易对"
          rules={[{ required: true }]}
        >
          <Select>
            <Select.Option value="BTCUSDT">BTC/USDT</Select.Option>
            <Select.Option value="ETHUSDT">ETH/USDT</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item
          name="interval"
          label="时间间隔"
          rules={[{ required: true }]}
        >
          <Select>
            <Select.Option value="1m">1分钟</Select.Option>
            <Select.Option value="5m">5分钟</Select.Option>
            <Select.Option value="1h">1小时</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            {initialValues ? '更新' : '创建'}
          </Button>
          <Button style={{ marginLeft: 8 }} onClick={onCancel}>
            取消
          </Button>
        </Form.Item>
      </Form>
    </Modal>
  );
}; 