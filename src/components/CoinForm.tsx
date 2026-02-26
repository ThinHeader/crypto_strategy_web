import React, { useEffect } from 'react';
import { Modal, Form, Input, Select, Checkbox } from 'antd';
import type { Coin } from '../types/coin';

interface CoinFormProps {
  visible: boolean;
  initialValues?: Partial<Coin> | null;
  onCancel: () => void;
  onSubmit: (values: Partial<Coin>) => Promise<void>;
}

export const CoinForm: React.FC<CoinFormProps> = ({
  visible,
  initialValues,
  onCancel,
  onSubmit,
}) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (visible) {
      form.setFieldsValue(initialValues || {});
    } else {
      form.resetFields();
    }
  }, [visible, initialValues, form]);

  return (
    <Modal
      title={initialValues ? '编辑币种' : '添加币种'}
      open={visible}
      onCancel={onCancel}
      onOk={() => form.submit()}
      destroyOnClose
    >
      {visible && (
        <Form
          form={form}
          layout="vertical"
          initialValues={initialValues || {}}
          onFinish={onSubmit}
        >
          <Form.Item name="id" hidden>
            <Input />
          </Form.Item>
          <Form.Item
            name="name"
            label="币种名称"
            rules={[{ required: true, message: '请输入币种名称' }]}
          >
            <Input placeholder="例如: Bitcoin" />
          </Form.Item>
          <Form.Item
            name="spot_symbol"
            label="交易对"
            rules={[{ required: true, message: '请输入交易对' }]}
          >
            <Input placeholder="例如: BTCUSDT" />
          </Form.Item>
          <Form.Item
            name="spot_keywords"
            label="关键词"
            rules={[{ required: true, message: '请输入关键词' }]}
          >
            <Select
              mode="tags"
              placeholder="输入关键词后按回车"
              tokenSeparators={[',']}
            />
          </Form.Item>
          <Form.Item
            name="ignore_keywords"
            label="忽略关键词"
          >
            <Select
              mode="tags"
              placeholder="输入关键词后按回车"
              tokenSeparators={[',']}
            />
          </Form.Item>
          <Form.Item
            name="is_blacklist"
            valuePropName="checked"
            label="是否黑名单"
          >
            <Checkbox>黑名单</Checkbox>
          </Form.Item>
        </Form>
      )}
    </Modal>
  );
}; 