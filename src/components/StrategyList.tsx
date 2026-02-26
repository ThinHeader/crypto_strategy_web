import React, { useState, useEffect } from 'react';
import { Table, Button, Space, message, Card, Empty } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useStrategyStore } from '../store/strategyStore';
import { StrategyForm } from './StrategyForm';
import type { Strategy } from '../types';

export const StrategyList: React.FC = () => {
  const { strategies, loading, fetchStrategies, startStrategy, stopStrategy, deleteStrategy } = useStrategyStore();
  const [formVisible, setFormVisible] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState<Strategy | null>(null);

  useEffect(() => {
    fetchStrategies();
  }, [fetchStrategies]);

  if (loading) {
    return (
      <Card title="策略管理">
        <Table loading={true} columns={[]} dataSource={[]} />
      </Card>
    );
  }

  if (!strategies || strategies.length === 0) {
    return (
      <Card title="策略管理">
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="暂无策略数据"
        >
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingStrategy(null);
              setFormVisible(true);
            }}
          >
            创建策略
          </Button>
        </Empty>
        <StrategyForm
          visible={formVisible}
          onCancel={() => setFormVisible(false)}
          onSubmit={async (values) => {
            try {
              await useStrategyStore.getState().createStrategy(values);
              message.success('创建策略成功');
              setFormVisible(false);
              fetchStrategies();
            } catch (error) {
              message.error('创建策略失败');
            }
          }}
        />
      </Card>
    );
  }

  const columns = [
    {
      title: '策略名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '交易对',
      dataIndex: 'symbol',
      key: 'symbol',
    },
    {
      title: '时间间隔',
      dataIndex: 'interval',
      key: 'interval',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <span>{status === 'running' ? '运行中' : '已停止'}</span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: Strategy) => (
        <Space>
          <Button
            type={record.status === 'running' ? 'default' : 'primary'}
            onClick={() => record.status === 'running' 
              ? stopStrategy(record.id) 
              : startStrategy(record.id)}
          >
            {record.status === 'running' ? '停止' : '启动'}
          </Button>
          <Button
            icon={<EditOutlined />}
            onClick={() => {
              setEditingStrategy(record);
              setFormVisible(true);
            }}
          />
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() => deleteStrategy(record.id)}
          />
        </Space>
      ),
    },
  ];

  return (
    <Card
      title="策略列表"
      extra={
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditingStrategy(null);
            setFormVisible(true);
          }}
        >
          创建策略
        </Button>
      }
    >
      <Table
        loading={loading}
        columns={columns}
        dataSource={strategies}
        rowKey="id"
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="暂无策略数据"
            >
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => {
                  setEditingStrategy(null);
                  setFormVisible(true);
                }}
              >
                创建策略
              </Button>
            </Empty>
          )
        }}
      />
      <StrategyForm
        visible={formVisible}
        initialValues={editingStrategy}
        onCancel={() => {
          setFormVisible(false);
          setEditingStrategy(null);
        }}
        onSubmit={async (values) => {
          try {
            if (editingStrategy) {
              await useStrategyStore.getState().updateStrategy(editingStrategy.id, values);
            } else {
              await useStrategyStore.getState().createStrategy(values);
            }
            message.success(`${editingStrategy ? '更新' : '创建'}策略成功`);
            setFormVisible(false);
            setEditingStrategy(null);
            fetchStrategies();
          } catch (error) {
            message.error(`${editingStrategy ? '更新' : '创建'}策略失败`);
          }
        }}
      />
    </Card>
  );
}; 