import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Button, Select, DatePicker, Table, message, Empty, Spin } from 'antd';
import { backtestApi } from '../services/api';
import { useStrategyStore } from '../store/strategyStore';
import type { BacktestResult } from '../types';

const { RangePicker } = DatePicker;

export const BacktestPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<BacktestResult | null>(null);
  const { strategies, loading: strategiesLoading, fetchStrategies } = useStrategyStore();

  useEffect(() => {
    fetchStrategies();
  }, [fetchStrategies]);

  if (strategiesLoading) {
    return (
      <Card title="策略回测">
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <Spin tip="加载策略列表..." />
        </div>
      </Card>
    );
  }

  if (!strategies || strategies.length === 0) {
    return (
      <Card title="策略回测">
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="暂无可用策略"
        >
          <Button 
            type="primary" 
            onClick={() => window.location.href = '/strategies'}
          >
            去创建策略
          </Button>
        </Empty>
      </Card>
    );
  }

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const response = await backtestApi.run(values.strategyId, {
        startDate: values.dateRange[0].toISOString(),
        endDate: values.dateRange[1].toISOString(),
        ...values,
      });
      setResults(response.data);
      message.success('回测完成');
    } catch (error) {
      message.error('回测失败');
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { title: '总收益率', dataIndex: 'totalReturn', key: 'totalReturn' },
    { title: '夏普比率', dataIndex: 'sharpeRatio', key: 'sharpeRatio' },
    { title: '最大回撤', dataIndex: 'maxDrawdown', key: 'maxDrawdown' },
    { title: '交易次数', dataIndex: 'totalTrades', key: 'totalTrades' },
  ];

  return (
    <div>
      <Card title="回测配置">
        <Form onFinish={onFinish} layout="vertical">
          <Form.Item name="strategyId" label="选择策略" rules={[{ required: true, message: '请选择策略' }]}>
            <Select placeholder="请选择策略">
              {strategies.map(s => (
                <Select.Option key={s.id} value={s.id}>{s.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="dateRange" label="回测时间范围" rules={[{ required: true, message: '请选择时间范围' }]}>
            <RangePicker showTime />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading}>
              开始回测
            </Button>
          </Form.Item>
        </Form>
      </Card>

      {results && (
        <Card title="回测结果" style={{ marginTop: 16 }}>
          <Table
            dataSource={[results]}
            columns={columns}
            pagination={false}
          />
        </Card>
      )}
    </div>
  );
}; 