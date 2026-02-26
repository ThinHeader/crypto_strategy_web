import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Table, Button, Space, Card, message, Empty, Spin, Input, Modal, Form, Select, Checkbox, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useCoinStore } from '../store/coinStore';
import { CoinForm } from '../components/CoinForm';
import type { Coin } from '../types/coin';
import { useNavigate } from 'react-router-dom';
import { usePriceStore } from '../store/priceStore';
import { coinRankApi } from '../services/coinRankApi';
import { color } from 'framer-motion';
export const CoinPage: React.FC = () => {
  const { coins, loading, fetchCoins } = useCoinStore();
  const [formVisible, setFormVisible] = useState(false);
  const [editingCoin, setEditingCoin] = useState<Coin | null>(null);
  const [searchName, setSearchName] = useState('');
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState<Record<string, Partial<Coin>>>({});
  const prices = usePriceStore((state) => state.prices);

  useEffect(() => {
    console.log('CoinPage mounted, calling fetchCoins');
    fetchCoins();
  }, [fetchCoins]);

  const filteredCoins = useMemo(() =>
    coins?.filter(coin =>
      !searchName || coin.name.toLowerCase().includes(searchName.toLowerCase())
    ),
    [coins, searchName]
  );

  const handleDataChange = useCallback((id: string, field: string, value: any) => {
    setEditedData(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value
      }
    }));
  }, []);

  if (loading) {
    return (
      <Card title="币种管理" style={{ height: 'calc(100vh - 57px)', overflow: 'hidden' }}>
        <div style={{ textAlign: 'center', padding: '10px' }}>
          <Spin>
            <div style={{ marginTop: 16 }}>加载中...</div>
          </Spin>
        </div>
      </Card>
    );
  }

  if (!coins) {
    console.log('Coins is undefined or null');
    return (
      <Card title="币种管理" style={{ height: 'calc(100vh - 57px)', overflow: 'hidden' }}>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="暂无币种数据"
        >
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingCoin(null);
              setFormVisible(true);
            }}
          >
            添加币种
          </Button>
        </Empty>
        <CoinForm
          visible={formVisible}
          onCancel={() => setFormVisible(false)}
          onSubmit={async (values) => {
            try {
              await useCoinStore.getState().createCoin(values);
              message.success('创建币种成功');
              setFormVisible(false);
              fetchCoins();
            } catch (error) {
              message.error('创建币种失败');
            }
          }}
        />
      </Card>
    );
  }

  if (coins.length === 0) {
    console.log('Coins array is empty');
    return (
      <Card title="币种管理" style={{ height: 'calc(100vh)', overflow: 'hidden' }}>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="暂无币种数据"
        >
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingCoin(null);
              setFormVisible(true);
            }}
          >
            添加币种
          </Button>
        </Empty>
        <CoinForm
          visible={formVisible}
          onCancel={() => setFormVisible(false)}
          onSubmit={async (values) => {
            try {
              await useCoinStore.getState().createCoin(values);
              message.success('创建币种成功');
              setFormVisible(false);
              fetchCoins();
            } catch (error) {
              message.error('创建币种失败');
            }
          }}
        />
      </Card>
    );
  }

  const columns = [
    // {
    //   title: '币种名称',
    //   dataIndex: 'name',
    //   key: 'name',
    //   width: '10%',
    // },
    {
      title: '交易对',
      dataIndex: 'spot_symbol',
      key: 'spot_symbol',
      width: '10%',
      render: (symbol: string, record: Coin) => {
        // 检查是否有合约交易对
        const hasFutures = record.symbols?.some(s => s.exchange === 'binance-futures');
        const hasSpot = record.symbols?.some(s => s.exchange === 'binance' || s.exchange === 'binance-margin');
        const hasBybitFutures = record.symbols?.some(s => s.exchange === 'bybit-perps');
        // 如果有合约交易对且没有现货交易对，则跳转到合约页面
        const type = hasFutures ? 'binance_futures' : hasBybitFutures ? 'bybit_futures' : 'spot';
        return (
          <a onClick={() => navigate(`/market?symbol=${symbol}&type=${type}`)}>{symbol}</a>
        );
      },
    },
    {
      title: '市值',
      dataIndex: 'market_cap',
      key: 'market_cap',
      width: '10%',
      render: (_: any, record: Coin) => {
        const baseSymbol1 = record.spot_symbol?.replace('USDT', '');
        // Remove leading '10' and leading '0's from baseSymbol
        const baseSymbol = baseSymbol1?.replace('10000000', '').replace('1000000', '').replace('100000', '')
        .replace('10000', '').replace('1000', '').replace('100', '').replace('10', '');
        if (!baseSymbol) return <span>-</span>;

        // Check cache
        const cached = localStorage.getItem(`marketCap_${baseSymbol}`);
        const cacheTime = localStorage.getItem(`marketCap_${baseSymbol}_time`);
        const now = Date.now();

        if (cached && cacheTime && now - parseInt(cacheTime) < 5 * 60 * 1000) {
          return <span>{cached}</span>;
        }

        // Fetch new data
        coinRankApi.getMarketCap(baseSymbol).then(cap => {
          let formattedCap;
          if (!cap) {
            formattedCap = '-';
          } else {
            formattedCap = cap;
          }

          localStorage.setItem(`marketCap_${baseSymbol}`, formattedCap);
          localStorage.setItem(`marketCap_${baseSymbol}_time`, now.toString());
        }).catch(error => {
          console.error(`Error fetching market cap for ${baseSymbol}:`, error);
        });

        return <span>-</span>;
      }
    },
    {
      title: '关键词',
      dataIndex: 'spot_keywords',
      key: 'spot_keywords',
      width: '15%',
      render: (keywords: string[] | null, record: Coin) => (
        isEditing ? (
          <Select
            mode="tags"
            style={{ width: '100%' }}
            value={editedData[record.id!]?.spot_keywords || keywords || []}
            onChange={(newKeywords) => {
              handleDataChange(record.id!, 'spot_keywords', newKeywords);
            }}
            tokenSeparators={[',']}
          />
        ) : (
          <span>{(keywords || []).join(', ')}</span>
        )
      ),
    },
    {
      title: '忽略关键词',
      dataIndex: 'ignore_keywords',
      key: 'ignore_keywords',
      width: '15%',
      render: (keywords: string[] | null, record: Coin) => (
        isEditing ? (
          <Select
            mode="tags"
            style={{ width: '100%' }}
            value={editedData[record.id!]?.ignore_keywords || keywords || []}
            onChange={(newKeywords) => {
              handleDataChange(record.id!, 'ignore_keywords', newKeywords);
            }}
            tokenSeparators={[',']}
          />
        ) : (
          <span>{(keywords || []).join(', ')}</span>
        )
      ),
    },
    {
      title: '交易黑名单',
      dataIndex: 'is_blacklist',
      key: 'is_blacklist',
      width: '10%',
      render: (isBlacklist: boolean, record: Coin) => (
        isEditing ? (
          <Checkbox
            checked={editedData[record.id!]?.is_blacklist ?? isBlacklist}
            onChange={(e) => {
              handleDataChange(record.id!, 'is_blacklist', e.target.checked);
            }}
          />
        ) : (
          <Checkbox checked={isBlacklist} disabled />
        )
      ),
    },
    {
      title: '交易所交易对',
      dataIndex: 'symbols',
      key: 'symbols',
      width: '30%',
      render: (symbols: Array<{ exchange: string; symbol: string }>) => {
        return (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {Array.isArray(symbols) && symbols.length > 0 ? (
              symbols.map((item, index) => {
                const exchangeUrlMap: Record<string, string> = {
                  'bybit-perps': `https://www.bybit.com/trade/usdt/${item.symbol}`,
                  'binance': `https://www.binance.com/zh-CN/trade/${item.symbol}`,
                  'binance-futures': `https://www.binance.com/zh-CN/futures/${item.symbol}`,
                };
                const url = exchangeUrlMap[item.exchange] || '#';

                let price: number | undefined;
                if (item.exchange === 'binance' || item.exchange === 'binance-margin') {
                  price = prices.spot[item.symbol];
                } else if (item.exchange === 'binance-futures') {
                  price = prices.futures[item.symbol];
                } else if (item.exchange === 'bybit-perps') {
                  price = prices.bybit_futures[item.symbol];
                }

                return (
                  <li key={index} style={{ marginBottom: '4px' }}>
                    {item.symbol.includes('USDT') ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          {item.exchange}: {item.symbol}
                        </a>
                        {price !== undefined && (
                          <span style={{
                            color: '#52c41a',
                            fontSize: '14px',
                            fontFamily: 'monospace'
                          }}>
                            ({price.toFixed(4)})
                          </span>
                        )}
                      </div>
                    ) : (
                      <span>{item.exchange}: {item.symbol}</span>
                    )}
                  </li>
                );
              })
            ) : (
              <li>无</li>
            )}
          </ul>
        );
      },
    },
    {
      title: '操作',
      key: 'action',
      width: '10%',
      render: (_: any, record: Coin) => (
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => {
              console.log('Editing coin:', record);
              setEditingCoin(record);
              setFormVisible(true);
            }}
          />
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() => useCoinStore.getState().deleteCoin(record.id!)}
          />
        </Space>
      ),
    },
  ];

  const cardBodyStyle = {
    height: 'calc(100vh - 57px)',
    display: 'flex',
    flexDirection: 'column' as const,
    overflow: 'hidden',
    padding: '0',
  } as React.CSSProperties;

  const handleBatchSave = async () => {
    try {
      const updates = Object.entries(editedData) as [string, Partial<Coin>][];
      await useCoinStore.getState().batchUpdateCoins(updates);
      setIsEditing(false);
      setEditedData({});
      fetchCoins();
    } catch (error) {
      message.error('批量更新失败');
    }
  };

  return (
    <>
      <Card
        title="币种管理"
        extra={
          <Space>
            <Input
              placeholder="搜索币种名称"
              allowClear
              onChange={(e) => setSearchName(e.target.value)}
              style={{ width: 200 }}
            />
            {isEditing ? (
              <>
                <Button onClick={() => {
                  setIsEditing(false);
                  setEditedData({});
                }}>
                  取消
                </Button>
                <Button type="primary" onClick={handleBatchSave}>
                  保存
                </Button>
              </>
            ) : (
              <>
                <Button onClick={() => setIsEditing(true)}>
                  批量编辑
                </Button>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => {
                    setEditingCoin(null);
                    setFormVisible(true);
                  }}
                >
                  添加币种
                </Button>
              </>
            )}
          </Space>
        }
        style={cardBodyStyle}
        bodyStyle={{ padding: 0, flex: 1 }}
      >
        <div style={{
          flex: 1,
          overflow: 'auto',
          msOverflowStyle: 'none',
          scrollbarWidth: 'none',
          margin: 0,
          position: 'relative',
          height: '100%',
        }}>
          <Table
            dataSource={filteredCoins}
            columns={columns}
            rowKey="id"
            pagination={{
              total: filteredCoins?.length,
              pageSize: 50,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条`,
              pageSizeOptions: ['50'],
              position: ['bottomCenter'],
              style: {
                width: '100%',
                padding: '16px 0',
                position: 'sticky',
                bottom: 0,
                backgroundColor: '#1f1f1f',
                zIndex: 10
              }
            }}
            scroll={{
              x: true,
              y: 'calc(100vh - 250px)'
            }}
            style={{
              width: '100%',
            }}
          />
        </div>
        <CoinForm
          visible={formVisible}
          initialValues={editingCoin}
          onCancel={() => {
            setFormVisible(false);
            setEditingCoin(null);
          }}
          onSubmit={async (values) => {
            try {
              if (editingCoin) {
                console.log('updating coin', editingCoin.id!, values);
                await useCoinStore.getState().updateCoin(editingCoin.id!, values);
                message.success('更新币种成功');
              } else {
                await useCoinStore.getState().createCoin(values);
                message.success('创建币种成功');
              }
              setFormVisible(false);
              setEditingCoin(null);
              fetchCoins();
            } catch (error) {
              message.error(editingCoin ? '更新币种失败' : '创建币种失败');
            }
          }}
        />
      </Card>
    </>
  );
};