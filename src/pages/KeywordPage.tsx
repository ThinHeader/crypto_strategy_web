import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Space, Card, message, Empty, Spin, Tabs, Input, Modal, Form, Select, InputNumber } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useKeywordStore } from '../store/keywordStore';
import { KeywordForm } from '../components/KeywordForm';
import type { Keyword } from '../types/keyword';
import { KeywordType, TradeDirection, TakeProfitType, TradeKeywordConfig, TakeProfitStrategy } from '../types/keyword';
import { TestPanel } from '../components/TestPanel';
import NewsTest from '../components/CustomNews';

export const KeywordPage: React.FC = () => {
  const { keywords, loading, fetchKeywords } = useKeywordStore();
  const [formVisible, setFormVisible] = useState(false);
  const [editingKeyword, setEditingKeyword] = useState<Keyword | null>(null);
  const [currentType, setCurrentType] = useState<KeywordType | null>(null);
  const [searchNewsName, setSearchNewsName] = useState('');
  const [searchTradeName, setSearchTradeName] = useState('');
  const [activeTab, setActiveTab] = useState('keywords');

  useEffect(() => {
    fetchKeywords();
  }, [fetchKeywords]);

  const handleDataChange = useCallback((id: string, field: string, value: any) => {
    // 此函数目前可保留，若后续无其他使用场景可移除
  }, []);

  const columns = [
    {
      title: '新闻关键词',
      dataIndex: 'name',
      key: 'name',
      ellipsis: true,
      width: '20%',
    },
    {
      title: '交易关键词详情',
      key: 'trade_keywords_details',
      width: '90%',
      render: (_, record: Keyword) => {
        return (
          <div>
            {record.trade_keywords.map((tradeKeyword, index) => (
              <div key={`${record.id}-trade-${index}`} style={{ border: '1px solid #dfb707', padding: '10px', marginBottom: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div style={{ width: '20%' }}>
                    <span>{tradeKeyword.name}</span>
                  </div>
                  <div style={{ width: '15%' }}>
                    <span>
                      {tradeKeyword.direction === TradeDirection.Long ? 
                        <span style={{ color: '#52c41a', fontWeight: 'bold' }}>做多</span> : 
                        tradeKeyword.direction === TradeDirection.Short ? 
                        <span style={{ color: '#f5222d', fontWeight: 'bold' }}>做空</span> : 
                        <span>不交易</span>}
                    </span>
                  </div>
                  <div style={{ width: '15%' }}>
                    <span style={{ color: '#1890ff' }}>BN现货：{tradeKeyword.spot_position_size}U</span><br/>
                    <span style={{ color: '#52c41a' }}>BN合约: {tradeKeyword.position_size}U</span><br/>
                    <span style={{ color: '#52c41a' }}>BY合约: {tradeKeyword.bybit_futures_position_size}U</span><br/>
                    <span style={{ color: '#f5222d' }}>合约止损: {(tradeKeyword.futures_stop_loss_percentage * 100).toFixed(1)}%</span><br/>
                    <span style={{ color: '#722ed1' }}>币安优先: {tradeKeyword.binance_priority ? '是' : '否'}</span>
                  </div>
                  <div style={{ width: '30%' }}>
                    {tradeKeyword.take_profit_strategies.map((strategy, sIndex) => (
                      <div key={`${record.id}-trade-${index}-strategy-${sIndex}`}>
                        {strategy.strategy_type === TakeProfitType.TimeBased && (
                          <span style={{ color: '#fa8c16', fontWeight: 'bold' }}>定时: {strategy.time_seconds}秒    平仓</span>
                        )}
                        {strategy.strategy_type === TakeProfitType.PercentageBased && (
                          <span style={{ color: '#13c2c2', fontWeight: 'bold' }}>波动: {strategy.target_percentage}%    平仓</span>
                        )}
                        {strategy.strategy_type === TakeProfitType.TrailingStopLoss && (
                          <span style={{ color: '#eb2f96', fontWeight: 'bold' }}>回撤: {strategy.trailing_rate}%    平仓</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        );
      },
    },
    {
      title: '操作',
      key: 'action',
      width: '10%',
      render: (_, record: Keyword) => (
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => {
              setEditingKeyword(record);
              setCurrentType(record.keyword_type);
              setFormVisible(true);
            }}
          />
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() => useKeywordStore.getState().deleteKeyword(record.id!)}
          />
        </Space>
      ),
    },
  ];

  const renderKeywordTable = (type: KeywordType, data: Keyword[]) => {
    const searchValue = type === KeywordType.News ? searchNewsName : searchTradeName;
    const setSearchValue = type === KeywordType.News ? setSearchNewsName : setSearchTradeName;
    const filteredData = data.filter(keyword => 
      !searchValue || keyword.name.toLowerCase().includes(searchValue.toLowerCase())
    );
    return (
      <Card
        extra={
          <Space>
            <Input
              placeholder={`搜索关键词`}
              allowClear
              onChange={(e) => setSearchValue(e.target.value)}
              style={{ width: 200 }}
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditingKeyword(null);
                setCurrentType(type);
                setFormVisible(true);
              }}
            >
              添加关键词
            </Button>
          </Space>
        }
      >
        {filteredData.length === 0 ? (
          <Empty description={`暂无${type === KeywordType.News ? '新闻' : '交易'}关键词`} />
        ) : (
          <Table
            dataSource={filteredData}
            columns={columns}
            rowKey="id"
            pagination={{
              defaultPageSize: 10,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条`,
            }}
          />
        )}
      </Card>
    );
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin>
          <div style={{ marginTop: 16 }}>加载中...</div>
        </Spin>
      </div>
    );
  }

  // 检查数据格式并转换
  const formattedKeywords = keywords.map(keyword => {
    return {
      ...keyword,
      trade_keywords: keyword.trade_keywords.map(tradeKeyword => {
        return {
          ...tradeKeyword,
          direction: tradeKeyword.direction === 'long' ? TradeDirection.Long 
                    : tradeKeyword.direction === 'short' ? TradeDirection.Short 
                    : TradeDirection.Ignore,
          take_profit_strategies: tradeKeyword.take_profit_strategies.map(strategy => {
            return {
              ...strategy,
              strategy_type: strategy.strategy_type 
            };
          })
        };
      })
    };
  });

  const items = [
    {
      key: 'keywords',
      label: '关键词',
      children: renderKeywordTable(
        KeywordType.News,
        formattedKeywords
      ),
    },
    {
      key: 'test',
      label: '匹配测试',
      children: <TestPanel />,
    },
    {
      key: 'newsTest',
      label: '新闻测试',
      children: <NewsTest />,
    },
  ];

  return (
    <>
      <Tabs 
        items={items} 
        activeKey={activeTab}
        onChange={setActiveTab}
      />
      <KeywordForm
        visible={formVisible}
        initialValues={editingKeyword}
        onCancel={() => {
          setFormVisible(false);
          setEditingKeyword(null);
          setCurrentType(null);
        }}
        onSubmit={async (values) => {
          try {
            if (editingKeyword) {
              await useKeywordStore.getState().updateKeyword(editingKeyword.id!, values);
              message.success('更新关键词成功');
            } else {
              await useKeywordStore.getState().createKeyword(values);
              message.success('创建关键词成功');
            }
            setFormVisible(false);
            setEditingKeyword(null);
            setCurrentType(null);
            fetchKeywords();
          } catch (error) {
            message.error(editingKeyword ? '更新关键词失败' : '创建关键词失败');
          }
        }}
      />
    </>
  );
};