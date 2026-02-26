import React, { useState } from 'react';
import { Form, Input, Button, Card, Table, Select, Spin } from 'antd';
import { keywordApi } from '../services/keywordApi';
import { useKeywordStore } from '../store/keywordStore';

const { TextArea } = Input;

interface TestResult {
  matches: [string, number][];
  duration_micros: number;
}

interface FormValues {
  text: string;
  patterns: string[];
}

// 添加关键词对象的接口定义
interface Keyword {
  id: number | string;
  name: string;
  keyword_type: string;
  trade_direction: string;
  created_at: string;
  updated_at: string;
}

export const TestPanel: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [form] = Form.useForm();
  const { keywords } = useKeywordStore();
  const [error, setError] = useState<string | null>(null);

  const onFinish = async (values: FormValues) => {
    setLoading(true);
    setError(null);
    try {
      const response = await keywordApi.filter({
        text: values.text,
        // 确保发送到后端的是关键词的 name 字段
        patterns: Array.isArray(values.patterns) ? values.patterns : [],
      });
      setResult(response.data.data);
    } catch (error) {
      console.error('匹配测试失败:', error);
      setError('测试过程中发生错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: '匹配关键词',
      dataIndex: '0',
      key: 'keyword',
    },
    {
      title: '位置',
      dataIndex: '1',
      key: 'position',
    },
  ];

  return (
    <Card>
      <Form form={form} onFinish={onFinish} layout="vertical">
        <Form.Item
          name="patterns"
          label="测试关键词"
        >
          <Select
            mode="tags"
            style={{ width: '100%' }}
            placeholder="请输入或选择要测试的关键词"
            options={Array.isArray(keywords) 
              ? keywords.map(k => ({ 
                  label: (k as Keyword).name, 
                  value: (k as Keyword).name 
                })) 
              : []
            }
            tokenSeparators={[',']}
          />
        </Form.Item>
        <Form.Item
          name="text"
          label="测试文本"
          rules={[{ required: true, message: '请输入测试文本' }]}
        >
          <TextArea
            rows={4}
            placeholder="请输入要测试的文本内容"
            style={{ marginBottom: 16 }}
          />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading}>
            开始测试
          </Button>
        </Form.Item>
      </Form>
      
      {error && (
        <div style={{ color: 'red', marginBottom: 16 }}>
          {error}
        </div>
      )}

      {result && (
        <div>
          <div style={{ marginBottom: 16 }}>
            匹配耗时: {result.duration_micros} μs
          </div>
          <Table
            dataSource={result.matches}
            columns={columns}
            rowKey={(record) => `${record[0]}-${record[1]}`}
            pagination={false}
          />
        </div>
      )}
    </Card>
  );
}; 