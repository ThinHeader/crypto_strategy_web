import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Card, Spin, Input, Popconfirm, Tag, message, Tooltip } from 'antd';
import { EditOutlined, DeleteOutlined, PlayCircleOutlined, PauseCircleOutlined, PlusOutlined, SearchOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { useScriptStrategyStore } from '../store/scriptStrategyStore';
import { ScriptStrategy as ScriptStrategyType } from '../types/script_strategy';

import ScriptStrategyForm from './ScriptStrategyForm';

const { Search } = Input;

const ScriptStrategy: React.FC = () => {
  const { scriptStrategies, loading, error, fetchScriptStrategies, deleteScriptStrategy, activateScriptStrategy, deactivateScriptStrategy } = useScriptStrategyStore();
  const [searchText, setSearchText] = useState('');
  const [formVisible, setFormVisible] = useState(false);
  const [currentStrategy, setCurrentStrategy] = useState<ScriptStrategyType | undefined>(undefined);

  useEffect(() => {
    fetchScriptStrategies();
  }, [fetchScriptStrategies]);

  const handleSearch = (value: string) => {
    setSearchText(value);
  };

  const filteredStrategies = scriptStrategies?.filter(strategy => {
    return (
      strategy.name.toLowerCase().includes(searchText.toLowerCase()) ||
      strategy.news_keyword.toLowerCase().includes(searchText.toLowerCase())
    );
  });

  const handleEdit = (strategy: ScriptStrategyType) => {
    setCurrentStrategy(strategy);
    setFormVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteScriptStrategy(id);
      message.success('脚本策略删除成功');
      // 添加这一行来刷新数据
      fetchScriptStrategies();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleToggleActive = async (strategy: ScriptStrategyType) => {
    try {
      if (strategy.is_active) {
        await deactivateScriptStrategy(strategy._id);
        message.success('脚本策略已停用');
      } else {
        await activateScriptStrategy(strategy._id);
        message.success('脚本策略已启用');
      }
      // 添加这一行来刷新数据
      fetchScriptStrategies();
    } catch (error) {
      message.error('操作失败');
    }
  };

  const handleAddNew = () => {
    setCurrentStrategy(undefined);
    setFormVisible(true);
  };

  const handleFormCancel = () => {
    setFormVisible(false);
    setCurrentStrategy(undefined);
  };

  const columns = [
    {
      title: '策略名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '新闻关键词',
      dataIndex: 'news_keyword',
      key: 'news_keyword',
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (isActive: boolean) => (
        isActive ? <Tag color="green">已启用</Tag> : <Tag color="red">已停用</Tag>
      ),
    },
    {
      title: '脚本内容',
      dataIndex: 'script_content',
      key: 'script_content',
      render: (script_content: string) => (
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', maxWidth: 300 }}>
          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
            {script_content}
          </div>
          <Tooltip title={script_content}>
            <QuestionCircleOutlined style={{ marginLeft: 8, color: '#1890ff', flexShrink: 0 }} />
          </Tooltip>
        </div>
      ),
    },
    // {
    //   title: '更新时间',
    //   dataIndex: 'updated_at',
    //   key: 'updated_at',
    //   render: (text: string) => new Date(text).toLocaleString(),
    // },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: ScriptStrategyType) => (
        <Space size="middle">
          <Button
            type="text"
            icon={record.is_active ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={() => handleToggleActive(record)}
          >
            {record.is_active ? '停用' : '启用'}
          </Button>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除这个脚本策略吗？"
            onConfirm={() => handleDelete(record._id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  if (error) {
    return <div>加载失败: {error}</div>;
  }

  return (
    <Card title="脚本策略管理">
      <Space direction="vertical" style={{ width: '100%' }}>
        <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'flex-end' }}>
          <Search
            placeholder="搜索策略名称或关键词"
            allowClear
            onSearch={handleSearch}
            style={{ width: 300 }}
          />
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleAddNew}
          >
            添加策略
          </Button>
        </Space>

        <Spin spinning={loading}>
          <Table
            columns={columns}
            dataSource={filteredStrategies}
            rowKey="_id"
            pagination={{ pageSize: 10 }}
            locale={{ emptyText: '暂无数据' }}
          />
        </Spin>

        <ScriptStrategyForm
          visible={formVisible}
          onCancel={handleFormCancel}
          initialValues={currentStrategy}
        />
      </Space>
    </Card>
  );
};

export default ScriptStrategy;