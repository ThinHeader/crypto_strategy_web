import React, { useState, useEffect, useRef, memo, useCallback, useMemo } from 'react';
import { Card, Table, Tabs, Statistic, Row, Col, Tag, Button, Space, Tooltip, Modal, Spin, message, Dropdown } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link, useNavigate } from 'react-router-dom';
import { accountApi, type AccountBalances, type AccountPositions } from '../services/accountApi';
import { ReloadOutlined } from '@ant-design/icons';
import { eventBus } from '../services/eventBus';
import { orderApi, type SpotPositionRequest, type FuturesPositionRequest, type BybitOrderRequest, type BybitCancelOrderRequest } from '../services/orderApi';
import { newsApi } from '../services/newsApi';
import { isEqual } from 'lodash';

const translateText = async (text: string): Promise<string> => {
  try {
    const cleanText = text
      .replace(/&gt;/g, '>')
      .replace(/&lt;/g, '<')
      .replace(/&amp;/g, '&')
      .replace(/[^\w\s\u4e00-\u9fff,.!?@#$%&*()[\]{}|/<>:;\"\'+-=~`]+/g, ' ')
      .trim();

    const data = await newsApi.translate(cleanText);
    const translatedParts = data[0].map(item => item[0]);
    return translatedParts.join(' ');
  } catch (error) {
    console.error('Translation error:', error);
    message.error('翻译失败，请稍后重试');
    return text;
  }
};


// 账户余额接口
interface AccountBalance {
  asset: string;
  free: string;
  locked: string;
  unrealizedProfit?: string;
  total?: string;
}

// 持仓接口
interface Position {
  symbol: string;
  positionAmt: string;
  positionSide: "LONG" | "SHORT"
  lockedAmt: string
  entryPrice: string;
  markPrice: string;
  unRealizedProfit: string;
  liquidationPrice: string;
  leverage: string;
  marginType: string;
}

const handleSpotSell = async (position: Position) => {
  try {
    const request: SpotPositionRequest = {
      symbol: position.symbol.replace('/', ''),
      side: 'SELL',
      order_type: 'MARKET',
      quantity: position.positionAmt,
    };

    const response = await orderApi.spotPosition(request);
    
    if (response.data.data.status === 200) {
      message.success('卖出订单已提交');
      // Trigger a refresh of the positions
      // eventBus.emit('accountUpdate');
    } else {
      message.error(`卖出失败: ${response.data.data.error?.msg || '未知错误'}`);
    }
  } catch (error) {
    console.error('卖出操作失败:', error);
    message.error('卖出操作失败');
  }
};
const handleFuturesClose = async (position: Position) => {
  console.log("开始执行平仓 position：", position);
  // 判断是哪个交易所的持仓
  if (position.marginType === 'binance-futures') {
    await handleBinanceFuturesClose(position);
  } else if (position.marginType === 'bybit-perps') {
    await handleBybitFuturesClose(position);
  } else if (position.marginType === 'binance-spot') {
    await handleSpotSell(position);
  } else {
    message.error('未知的交易所类型');
  }
}

const handleBybitFuturesClose = async (position: Position) => {
  // Bybit平仓
  try {
    const request: BybitOrderRequest = {
      category: 'linear',
      symbol: position.symbol.replace('/', '').replace('永续', ''),
      side: position.positionSide == "LONG" ? 'Sell' : 'Buy', // 如果是多仓，卖出平仓；如果是空仓，买入平仓
      order_type: 'Market',
      qty: Math.abs(Number(position.positionAmt)).toString(),
      reduce_only: true,
      position_idx: position.positionSide == "LONG" ? 1 : 2,
    };

    const response = await orderApi.placeBybitOrder(request);
    
    if (response.data.success && response.data.data.retCode === 0) {
      message.success('Bybit平仓订单已提交');
      // 触发账户数据更新
      // eventBus.emit('accountUpdate');
    } else {
      // 显示具体的错误信息
      const errorMsg = response.data.data.retMsg || '未知错误';
      const errorCode = response.data.data.retCode || '';
      message.error(`Bybit平仓失败 [${errorCode}]: ${errorMsg}`);
    }
  } catch (error) {
    console.error('Bybit平仓操作失败:', error);
    message.error('Bybit平仓操作失败');
  }
}
const handleBinanceFuturesClose = async (position: Position) => {
  try {
    const request: FuturesPositionRequest = {
      symbol: position.symbol.replace('/', '').replace('永续', ''),
      side: Number(position.positionAmt) > 0 ? 'SELL' : 'BUY', // If long position, sell to close; if short position, buy to close
      order_type: 'MARKET',
      quantity: Math.abs(Number(position.positionAmt)).toString(),
      position_side: Number(position.positionAmt) > 0 ? 'LONG' : 'SHORT'
    };

    const response = await orderApi.futuresPosition(request);
    // console.log("平仓response---------------------------------:", response);
    if (response.data.data?.status === 200) {
      message.success('平仓订单已提交');
      // Trigger a refresh of the positions
      // eventBus.emit('accountUpdate');
    } else {
      message.error(`平仓失败: ${response.data.data.error?.msg || '未知错误'}`);
    }
  } catch (error) {
    console.error('平仓操作失败:', error);
    message.error('平仓操作失败');
  }
};

// 添加取消订单的处理函数
const handleCancelAllOrders = async (symbol: string) => {
  try {
    const response = await orderApi.cancelAllSpotOrders({ 
      symbol: symbol.replace('/', ''),
    });
    
    if (response.data.data.status === 200) {
      message.success('已取消所有挂单');
    } else {
      message.error(`取消失败: ${response.data.data.error?.msg || '未知错误'}`);
    }
  } catch (error) {
    console.error('取消订单失败:', error);
    message.error('取消订单失败');
  }
};

// 将 positionColumns 改为函数，接收新闻数据和导航函数作为参数
const getPositionColumns = (spotToNews: Record<string, any>, futuresToNews: Record<string, any>, translatedTitles: Record<string, string>, navigate: any): ColumnsType<Position> => [
  {
    title: '类型',
    key: 'type',
    render: (_, record) => (
      <Tag color={record.marginType === 'binance-spot' ? 'blue' : record.marginType === 'binance-futures' ? 'orange' : 'black'}>
        {record.marginType === 'binance-spot' ? '币安-现货' : record.marginType === 'binance-futures' ? '币安-合约' : 'Bybit-永续'}
      </Tag>
    ),
  },
  {
    title: '交易对',
    dataIndex: 'symbol',
    key: 'symbol',
    render: (symbol: string, record) => {
      const isSpot = record.marginType === 'binance-spot';

      const newsData = isSpot ? spotToNews[record.symbol] : futuresToNews[`${record.symbol}:${record.positionSide}`];
      const hasNews = newsData && newsData.length > 0;

      return (
        <Dropdown
          trigger={['contextMenu']}
        >
          <a 
            onClick={(e) => {
                e.preventDefault();
                const cleanSymbol = symbol.replace('/', '').replace('永续', '');
                if (record.marginType === 'binance-spot') {

                  navigate(`/market?symbol=${cleanSymbol}&interval=1m&type=spot`);
                } else if (record.marginType === 'binance-futures') {
                  navigate(`/market?symbol=${cleanSymbol}&interval=1m&type=binance_futures`);
                } else if (record.marginType === 'bybit-perps') {
                  navigate(`/market?symbol=${cleanSymbol}&interval=1m&type=bybit_futures`);
                } else {
                  navigate(`/market?symbol=${cleanSymbol}&interval=1m`);
                }
              }}
            style={{ cursor: 'pointer' }}
          >
            {symbol} {record.marginType !== 'binance-spot' && <Tag color="orange">{record.leverage}x</Tag>}

            {hasNews && (
              <Tag color="blue" style={{ marginLeft: '4px' }}>
                新闻
              </Tag>
            )}
          </a>
        </Dropdown>
      );
    },
  },
  {
    title: '可用持仓',
    dataIndex: 'positionAmt',
    key: 'positionAmt',
    render: (amt: string, record: Position) => (
      <Tooltip title={record.lockedAmt && Number(record.lockedAmt) !== 0 ? `冻结持仓: ${record.lockedAmt}` : null}>
        <span style={{ color: Number(amt) >= 0 ? '#52c41a' : '#f5222d' }}>
          {amt}
        </span>
      </Tooltip>
    ),
  },
  {
    title: '开仓均价',
    dataIndex: 'entryPrice',
    key: 'entryPrice',
    render: (price: string) => `$${price}`,
  },
  {
    title: '标记价格',
    dataIndex: 'markPrice',
    key: 'markPrice',
    render: (price: string, record) => (
      <Tooltip title="用于计算未实现盈亏的参考价格">
        <span style={{ 
          color: Number(price) > Number(record.entryPrice) ? '#52c41a' : '#f5222d' 
        }}>
          ${price}
        </span>
      </Tooltip>
    ),
  },
  {
    title: '盈亏(回报率)',
    dataIndex: 'unRealizedProfit',
    key: 'unRealizedProfit',
    render: (profit: string, record) => {
      const profitNum = Number(profit);
      const isLong = Number(record.positionAmt) > 0;
      const entryPrice = parseFloat(record.entryPrice);
      const positionAmt = parseFloat(record.positionAmt);
      const leverage = parseFloat(record.leverage);

      // 计算初始投资，考虑杠杆
      const initialInvestment = (entryPrice * Math.abs(positionAmt)) / leverage;

      // 计算回报率
      const roi = initialInvestment !== 0 ? (profitNum / initialInvestment) * 100 : 0;

      return (
        <Tooltip title={`${isLong ? '做多' : '做空'}持仓的当前盈亏`}>
          <div style={{ textAlign: 'right' }}>
            <span style={{ 
              color: profitNum >= 0 ? '#52c41a' : '#f5222d',
              fontWeight: 'bold',
              display: 'block'
            }}>
              {profitNum >= 0 ? '+' : ''}{profitNum.toFixed(2)} U
            </span>
            <span style={{ 
              color: roi >= 0 ? '#52c41a' : '#f5222d',
              fontSize: '12px'
            }}>
              {roi.toFixed(2)}%
            </span>
          </div>
        </Tooltip>
      );
    },
  },
  {
    title: '保证金(U)',
    key: 'margin',
    render: (_, record) => {
      const margin = record.marginType === 'binance-spot' 

        ? '-' 
        : (Math.abs(Number(record.positionAmt)) * Number(record.markPrice) / Number(record.leverage)).toFixed(2);
      const marginType = record.marginType === 'binance-spot' ? '' : record.marginType === 'isolated' ? '逐仓' : '全仓';

      return (
        <span style={{ textAlign: 'right', display: 'block' }}>
          {margin} {marginType && <Tag color="blue" style={{ fontSize: '10px' }}>{marginType}</Tag>}
        </span>
      );
    },
  },
  {
    title: '操作',
    key: 'action',
    fixed: 'right',
    width: 200,
    className: 'action-column',
    render: (_, record) => {
      const isSpot = record.marginType === 'binance-spot';
      const hasPosition = Number(record.positionAmt) !== 0;
      const hasLocked = Number(record.lockedAmt) !== 0;
      return (
        <Space>
          {isSpot ? (
            // 现货操作按钮
            <>
              <Button 
                size="small" 
                danger
                onClick={() => handleSpotSell(record)}
                disabled={!hasPosition}
              >
                卖出
              </Button>
              <Button 
                size="small" 
                danger
                onClick={() => handleCancelAllOrders(record.symbol)}
                disabled={!hasLocked}
              >
                解冻
              </Button>
            </>
          ) : (
            // 合约操作按钮
            <>
              {hasPosition ? (
                // 有持仓时显示平仓和调整杠杆
                <>
                  <Button 
                    size="small" 
                    danger
                    onClick={() => handleFuturesClose(record)}
                  >
                    平仓
                  </Button>
                </>
              ) : (
                // 无持仓时显示开多和开空
                <>
                  <Button size="small" type="primary">
                    开多
                  </Button>
                  <Button size="small" danger>
                    开空
                  </Button>
                </>
              )}
            </>
          )}
        </Space>
      );
    },
  }
];

// AccountOverview 组件
const AccountOverview: React.FC<{
  accountBalances: AccountBalances | null;
  totalUnrealizedProfit: string;
  onSync: () => void;
}> = memo(({ accountBalances, totalUnrealizedProfit, onSync }) => {
  if (!accountBalances) return null;

  const isMobile = window.innerWidth <= 768;

  const formatNumber = (value: string = '0') => {
    const num = parseFloat(value);
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  return (
    <Card 
      title="账户概览" 
      style={{ 
        marginBottom: 16,
        ...(isMobile && {
          margin: 0,
          borderRadius: 0,
          border: 'none'
        })
      }}
      bodyStyle={{ 
        padding: isMobile ? '8px 0' : '12px'
      }}
      extra={
        <Button 
          type="link" 
          onClick={onSync}
          icon={<ReloadOutlined />}
        >
          同步
        </Button>
      }
    >
      <Row gutter={16} align="middle">
        <Col span={24}>
          <Card 
            type="inner"
            bodyStyle={{ 
              padding: isMobile ? '8px 8px' : '8px 16px'
            }}
            style={isMobile ? {
              border: 'none',
              borderRadius: 0
            } : undefined}
          >
            <Row 
              justify="start" 
              align="middle" 
              style={{ width: '100%' }}
            >
              <Col span={6}>
                <div 
                  style={{ 
                    display: 'inline-block',
                    background: '#F0B90B',
                    color: '#fff',
                    padding: '2px 8px',
                    fontSize: '12px',
                    borderRadius: '2px',
                    textAlign: 'center'
                  }}
                >
                  Binance
                </div>
              </Col>
              <Col span={9}>
                <span style={{ whiteSpace: 'nowrap' }}>
                  现货(U): 
                  <span style={{ 
                    color: '#1890ff',
                    fontWeight: 'bold',
                    marginLeft: '8px',
                    fontSize: isMobile ? '14px' : '16px'
                  }}>
                    {formatNumber(accountBalances.spot.free)}
                  </span>
                </span>
              </Col>
              <Col span={9}>
                <span style={{ whiteSpace: 'nowrap' }}>
                  合约(U): 
                  <span style={{ 
                    color: '#1890ff',
                    fontWeight: 'bold',
                    marginLeft: '8px',
                    fontSize: isMobile ? '14px' : '16px'
                  }}>
                    {formatNumber(accountBalances.futures.free)}
                  </span>
                </span>
              </Col>
            </Row>
            <Row 
              justify="start" 
              align="middle" 
              style={{ width: '100%', marginTop: '8px' }}
            >
              <Col span={6}>
                <div 
                  style={{ 
                    display: 'inline-block',
                    background: '#000000',
                    color: '#fff',
                    padding: '2px 8px',
                    fontSize: '12px',
                    borderRadius: '2px',
                    textAlign: 'center'
                  }}
                >
                  &nbsp;&nbsp;&nbsp;Bybit&nbsp;&nbsp;&nbsp;
                </div>
              </Col>
              <Col span={18}>
                <span style={{ whiteSpace: 'nowrap' }}>
                  统一账户(U): 
                  <span style={{ 
                    color: '#1890ff',
                    fontWeight: 'bold',
                    marginLeft: '8px',
                    fontSize: isMobile ? '14px' : '16px'
                  }}>
                    {formatNumber(accountBalances.bybit.free)}
                  </span>
                </span>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>
    </Card>
  );
});

// 添加一个新的TimeAgo组件
const TimeAgo: React.FC<{ timestamp: number }> = memo(({ timestamp }) => {
  const [timeAgo, setTimeAgo] = useState<string>('');

  useEffect(() => {
    const calculateTimeAgo = () => {
      const seconds = Math.floor((Date.now() - timestamp) / 1000);
      setTimeAgo(`${seconds}`);
    };

    calculateTimeAgo();
    const timer = setInterval(calculateTimeAgo, 1000);

    return () => clearInterval(timer);
  }, [timestamp]);

  return (
    <span>
      <span style={{ 
        color: '#52c41a', 
        fontSize: '14px',
        fontWeight: 'bold',
        marginRight: '2px'
      }}>
        {timeAgo}
      </span>
      秒前
    </span>
  );
});

// PositionsTable 组件
const PositionsTable: React.FC<{
  spotPositions: Position[];
  futuresPositions: Position[];
  bybitFuturesPositions: Position[];
  spotToNews: Record<string, any>;
  futuresToNews: Record<string, any>;
}> = memo(({ spotPositions, futuresPositions, bybitFuturesPositions, spotToNews, futuresToNews }) => {
  const navigate = useNavigate();
  const [translatedTitles, setTranslatedTitles] = useState<Record<string, string>>({});
  const isMobile = window.innerWidth <= 768;
  
  // 根据设备类型选择要显示的列
  const visibleColumns = useMemo(() => {
    const columns = getPositionColumns(spotToNews, futuresToNews, translatedTitles, navigate);
    if (isMobile) {
      return columns.filter(column => 
        ['symbol', 'unRealizedProfit', 'action'].includes(column.key as string)
      ).map(column => ({
        ...column,
        // 移动端调整列宽
        ...(column.key === 'symbol' && { width: 120 }),
        ...(column.key === 'unRealizedProfit' && { width: 100 }),
        ...(column.key === 'action' && { width: 80 }),
      }));
    }
    return columns;
  }, [isMobile, spotToNews, futuresToNews, translatedTitles, navigate]);

  // 使用 useMemo 缓存合并后的数据源
  const dataSource = useMemo(() => {
    return [...futuresPositions, ...bybitFuturesPositions, ...spotPositions];
  }, [futuresPositions, spotPositions, bybitFuturesPositions]);

  // 使用 useCallback 缓存 rowKey 函数
  const getRowKey = useCallback((record: Position) => 
    `${record.symbol}-${record.marginType}-${Number(record.positionAmt) > 0 ? 'long' : 'short'}`, 
    []
  );

  // 使用 useCallback 缓存 expandedRowRender 函数
  const expandedRowRender = useCallback((record: Position) => {
    const isSpot = record.marginType === 'binance-spot';

    const newsData = isSpot ? spotToNews[record.symbol] : futuresToNews[`${record.symbol}:${record.positionSide}`];

    if (!newsData || newsData.length === 0) {
      return null;
    }

    return (
      <div style={{ padding: '5px 25px', borderRadius: '5px' }}>
        {/* 使用 reduce 和 Set 进行去重 */}
        {newsData.reduce((uniqueNews, news) => {
          const isDuplicate = uniqueNews.some(item => item.news_id === news.news_id);
          if (!isDuplicate) {
            uniqueNews.push(news);
          }
          return uniqueNews;
        }, [] as typeof newsData).map((news) => (
          <div key={news.news_id} style={{ 
            display: 'grid',
            gridTemplateColumns: 'auto 100px',
            gap: '16px',
            alignItems: 'start',
            marginBottom: '8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start' }}>
              <Tag color="blue" style={{ marginRight: '8px', marginTop: '2px' }}>{news.news_source}</Tag>
              <div style={{ flex: 1 }}>
                <span style={{ color: '#aaa', display: 'block' }}>
                  {news.news_title}
                </span>
                {translatedTitles[news.news_id] && (
                  <div style={{ 
                    marginTop: '4px', 
                    padding: '4px', 
                    border: '1px solid #ddd', 
                    borderRadius: '8px', 
                    color: '#999'
                  }}>
                    {translatedTitles[news.news_id]}
                  </div>
                )}
              </div>
            </div>
            
            <div style={{ 
              textAlign: 'right',
              color: '#999',
              fontSize: '12px'
            }}>
              <TimeAgo timestamp={news.time} />
            </div>
          </div>
        ))}
      </div>
    );
  }, [spotToNews, futuresToNews, translatedTitles]);

  // 添加默认展开行的计算逻辑
  const defaultExpandedRowKeys = useMemo(() => {
    const expandedKeys: string[] = [];
    
    // 检查现货持仓是否有新闻
    spotPositions.forEach(position => {
      const hasNews = spotToNews[position.symbol]?.length > 0;
      if (hasNews) {
        expandedKeys.push(`${position.symbol}-${position.marginType}-${Number(position.positionAmt) > 0 ? 'long' : 'short'}`);
      }
    });

    // 检查合约持仓是否有新闻
    futuresPositions.forEach(position => {
      const hasNews = futuresToNews[`${position.symbol}:${position.positionSide}`]?.length > 0;
      if (hasNews) {
        expandedKeys.push(`${position.symbol}-${position.marginType}-${Number(position.positionAmt) > 0 ? 'long' : 'short'}`);

      }
    });

    return expandedKeys;
  }, [spotPositions, futuresPositions, bybitFuturesPositions, spotToNews, futuresToNews]);

  useEffect(() => {
    const translateNewsTitles = async () => {
      const allNews = [...Object.values(spotToNews), ...Object.values(futuresToNews)].flat();
      const untranslatedNews = allNews.filter(news => !translatedTitles[news.news_id]);
      
      if (untranslatedNews.length === 0) return;

      const translations = await Promise.all(
        untranslatedNews.map(async (news) => {
          const translatedTitle = await translateText(news.news_title);
          return { id: news.news_id, title: translatedTitle };
        })
      );

      setTranslatedTitles(prev => ({
        ...prev,
        ...translations.reduce((acc, item) => {
          acc[item.id] = item.title;
          return acc;
        }, {})
      }));
    };

    translateNewsTitles();
  }, [spotToNews, futuresToNews]);

  return (
    <Card 
      title="持仓信息"
      style={isMobile ? {
        margin: 0,
        borderRadius: 0,
        border: 'none'
      } : undefined}
      bodyStyle={isMobile ? {
        padding: '8px 0'
      } : undefined}
    >
      <Table
        columns={visibleColumns}
        dataSource={dataSource}
        pagination={{
          pageSize: 10,
          total: dataSource.length,
          showSizeChanger: false,
          showQuickJumper: false,
          size: isMobile ? "small" : "default"
        }}
        size={isMobile ? "small" : "middle"}
        rowKey={getRowKey}
        expandedRowRender={expandedRowRender}
        defaultExpandedRowKeys={defaultExpandedRowKeys}
        scroll={isMobile ? { x: true } : undefined}
        className={isMobile ? 'mobile-positions-table' : ''}
      />
    </Card>
  );
}, (prevProps, nextProps) => {
  return (
    isEqual(prevProps.spotPositions, nextProps.spotPositions) &&
    isEqual(prevProps.futuresPositions, nextProps.futuresPositions) &&
    isEqual(prevProps.spotToNews, nextProps.spotToNews) &&
    isEqual(prevProps.futuresToNews, nextProps.futuresToNews) && 
    isEqual(prevProps.bybitFuturesPositions, nextProps.bybitFuturesPositions)
  );
});

// 添加移动端样式
const styles = `
  .mobile-positions-table .ant-table {
    font-size: 12px;
  }

  .mobile-positions-table .ant-table-cell {
    padding: 8px 4px !important;
    white-space: nowrap;
  }

  .mobile-positions-table .ant-table-row .action-column .ant-space {
    gap: 4px !important;
  }

  .mobile-positions-table .ant-table-row .action-column .ant-btn {
    padding: 0 8px;
    height: 24px;
    font-size: 12px;
  }

  .mobile-positions-table .ant-table-expanded-row .ant-table-cell {
    padding: 8px !important;
  }
`;

// 将样式添加到文档中
if (typeof document !== 'undefined') {
  const styleElement = document.createElement('style');
  styleElement.innerHTML = styles;
  document.head.appendChild(styleElement);
}

export const OrdersPage: React.FC = () => {
  // 1. 状态定义
  const navigate = useNavigate();
  const [accountBalances, setAccountBalances] = useState<AccountBalances | null>(null);
  const [positions, setPositions] = useState<AccountPositions | null>(null);
  const [spotPositions, setSpotPositions] = useState<Position[]>([]);
  const [futuresPositions, setFuturesPositions] = useState<Position[]>([]);
  const [bybitFuturesPositions, setBybitFuturesPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [spotToNews, setSpotToNews] = useState<Record<string, any>>({});
  const [futuresToNews, setFuturesToNews] = useState<Record<string, any>>({});

  // 计算总未实现盈亏
  const totalUnrealizedProfit = useMemo(() => {
    // Remove spot positions from calculation, only use futures
    const futuresProfit = futuresPositions.reduce((sum, position) => 
      sum + parseFloat(position.unRealizedProfit || '0'), 0);
    return futuresProfit.toFixed(2);
  }, [futuresPositions]); // Updated dependencies to only include futuresPositions

  // 定义 handlePriceUpdate
  const handlePriceUpdate = useCallback((data: any) => {
    if (!data?.spot_prices || !data?.futures_prices || !data?.bybit_futures_prices) {
      console.warn('Invalid price update data:', data);
      return;
    }

    const { spot_prices, futures_prices, bybit_futures_prices } = data;
    
    // Update spot positions
    setSpotPositions(prev => prev.map(position => {
      try {
        // Get symbol without /USDT format
        const symbol = position.symbol.replace('/', '');
        const currentPrice = spot_prices[symbol];
        
        if (!currentPrice) {
          return position;
        }

        const positionAmt = parseFloat(position.positionAmt);
        const entryPrice = parseFloat(position.entryPrice);
        const unRealizedProfit = (currentPrice - entryPrice) * positionAmt;

        return {
          ...position,
          markPrice: currentPrice.toString(),
          unRealizedProfit: unRealizedProfit.toFixed(2)
        };
      } catch (error) {
        console.error('Error updating spot position:', error, position);
        return position;
      }
    }));

    // Update futures positions
    setFuturesPositions(prev => prev.map(position => {
      try {
        const symbol = position.symbol.replace('/', '').replace('永续', '');
        const currentPrice = futures_prices[symbol];
        
        if (!currentPrice) {
          return position;
        }

        const positionAmt = parseFloat(position.positionAmt);
        const entryPrice = parseFloat(position.entryPrice);
        const leverage = parseFloat(position.leverage);
        
        // 计算未实现盈亏时考虑杠杆倍数
        const unRealizedProfit = positionAmt >= 0 
          ? (currentPrice - entryPrice) * positionAmt
          : (entryPrice - currentPrice) * Math.abs(positionAmt);

        return {
          ...position,
          markPrice: currentPrice.toString(),
          unRealizedProfit: unRealizedProfit.toFixed(2)
        };
      } catch (error) {
        console.error('Error updating futures position:', error, position);
        return position;
      }
    }));
    // Update futures positions
    setBybitFuturesPositions(prev => prev.map(position => {
      try {
        const symbol = position.symbol.replace('/', '').replace('永续', '');
        const currentPrice = bybit_futures_prices[symbol];
        if (!currentPrice) {
          return position;
        }
        const positionAmt = position.positionSide==='LONG'?parseFloat(position.positionAmt):position.positionAmt.startsWith('-')?parseFloat(position.positionAmt):parseFloat('-'+position.positionAmt);
        const entryPrice = parseFloat(position.entryPrice);
        position.positionAmt = positionAmt.toString();
        // 计算未实现盈亏时考虑杠杆倍数
        const unRealizedProfit = positionAmt >= 0 
          ? (currentPrice - entryPrice) * positionAmt
          : (entryPrice - currentPrice) * Math.abs(positionAmt);
        return {
          ...position,
          markPrice: currentPrice.toString(),
          unRealizedProfit: unRealizedProfit.toFixed(2)
        };
      } catch (error) {
        console.error('Error updating futures position:', error, position);
        return position;
      }
    }));
  }, []);

  // 2. 数据获取函数
  const fetchInitialData = async () => {
    try {
      // setLoading(true);
      const [balancesRes, positionsRes] = await Promise.all([
        accountApi.getBalances(),
        accountApi.getPositions(),
      ]);

      if (balancesRes.data && positionsRes.data) {
        setAccountBalances(balancesRes.data);
        setPositions(positionsRes.data);
        setSpotToNews(positionsRes.data.spot_to_news || {});
        setFuturesToNews(positionsRes.data.futures_to_news || {});
        
        // 格式化持仓数据
        const formattedSpotPositions = positionsRes.data.spot.map(position => ({
          ...position,
          symbol: `${position.symbol}USDT`, 
          marginType: 'binance-spot',
          leverage: '1',
          liquidationPrice: '0',
        })).sort((a, b) => a.symbol.localeCompare(b.symbol));

        const formattedFuturesPositions = positionsRes.data.futures.map(position => ({
          ...position,
          symbol: position.symbol,
          marginType: "binance-futures",
          leverage: position.leverage,
          liquidationPrice: position.liquidationPrice,
        })).sort((a, b) => a.symbol.localeCompare(b.symbol));

        const formattedBybitFuturesPositions = positionsRes.data.bybit_futures.map(position => ({
          ...position,
          symbol: position.symbol,
          marginType: "bybit-perps",
          leverage: position.leverage,
          liquidationPrice: position.liquidationPrice,
        })).sort((a, b) => a.symbol.localeCompare(b.symbol));

        setSpotPositions(formattedSpotPositions);
        setFuturesPositions(formattedFuturesPositions);
        setBybitFuturesPositions(formattedBybitFuturesPositions);
      }
    } catch (error) {
      console.error('获取数据失败:', error);
      message.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };
  const handleSync = useCallback(async () => {
    try {
      setLoading(true);
      // 只调用同步 API
      await accountApi.syncAccountData();
      message.success('同步数据成功');
    } catch (error) {
      console.error('同步数据失败:', error);
      message.error('同步数据失败');
    } finally {
      setLoading(false);
    }
  }, []);
  // 在手动刷新数据时重置重连计数器
  const handleRefresh = useCallback(() => {
    fetchInitialData();
  }, []);

  // 添加事件监听
  useEffect(() => {
    let debounceTimer: NodeJS.Timeout | null = null;
    const debounceTime = 350; // 可以根据需要调整防抖时间

    const handleAccountUpdate = () => {
      // 清除之前的定时器
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      // 设置新的定时器
      debounceTimer = setTimeout(() => {
        handleRefresh();
      }, debounceTime);
    };

    // 订阅事件
    eventBus.on('accountUpdate', handleAccountUpdate);
    eventBus.on('priceUpdate', handlePriceUpdate);
    
    // 初始加载数据
    fetchInitialData();

    // 清理函数
    return () => {
      eventBus.off('accountUpdate', handleAccountUpdate);
      eventBus.off('priceUpdate', handlePriceUpdate);
      // 组件卸载时清除定时器
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    };
  }, [handleRefresh, handlePriceUpdate]);

  // 7. 渲染组件
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <AccountOverview 
        accountBalances={accountBalances}
        totalUnrealizedProfit={totalUnrealizedProfit}
        onSync={handleSync}
      />
      <PositionsTable 
        spotPositions={spotPositions}
        futuresPositions={futuresPositions}
        bybitFuturesPositions={bybitFuturesPositions}
        spotToNews={spotToNews}
        futuresToNews={futuresToNews}
      />
    </div>
  );
};

