import React, { useState, useEffect, useCallback } from 'react';
import { Card, Select } from 'antd';
import { KlineChart } from '../components/KlineChart';
import { useSearchParams } from 'react-router-dom';
import { accountApi } from '../services/accountApi';
import type { AccountPositions } from '../services/accountApi';
import { useConfigStore } from '../store/configStore';
import OrderButtons from '../components/OrderButtons';
import BybitOrderButtons from '../components/BybitOrderButtons';
interface KlineData {
  t: number;  // opening time
  o: string;  // open price
  h: string;  // high price
  l: string;  // low price
  c: string;  // close price
  v: string;  // volume
}

// 基础交易对列表
const TRADING_PAIRS = [
  { symbol: 'BTCUSDT', name: 'BTC/USDT' },
  { symbol: 'ETHUSDT', name: 'ETH/USDT' },
];

export const MarketPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const urlSymbol = searchParams.get('symbol');
  const urlType = searchParams.get('type');
  const [type, setType] = useState(urlType || 'binance_futures');
  const { config, getConfig } = useConfigStore();
  // 添加状态来存储扩展后的交易对列表
  const [extendedTradingPairs, setExtendedTradingPairs] = useState([...TRADING_PAIRS]);
  // 添加状态来存储账户持仓信息
  const [accountPositions, setAccountPositions] = useState<AccountPositions | null>(null);

  // 如果 URL 中的交易对不在预定义列表中，则添加它
  useEffect(() => {
    if (urlSymbol) {
      setExtendedTradingPairs(prev => {
        // 检查交易对是否已存在
        if (prev.some(p => p.symbol === urlSymbol)) {
          return prev;
        }
        // 添加新的交易对
        return [
          ...prev,
          {
            symbol: urlSymbol,
            name: `${urlSymbol.replace('USDT', '')}/USDT`
          }
        ];
      });
    }
  }, [urlSymbol]);
  useEffect(() => {
    getConfig();
    console.log('Fetching config...');
  }, [getConfig]);
  const initialSymbol = urlSymbol || 'BTCUSDT';
  const initialInterval = searchParams.get('interval') || '1m';

  const [currentPair, setCurrentPair] = useState(initialSymbol);
  const [interval, setInterval] = useState(initialInterval);

  // 添加获取账户持仓信息的函数
  const fetchAccountPositions = useCallback(async () => {
    try {
      const response = await accountApi.getPositions();
      if (response.data) {
        setAccountPositions(response.data);

        // 从持仓信息中提取交易对并扩充交易对列表
        const positionSymbols = new Set<string>();

        // // 添加现货持仓的交易对
        // response.data.spot.forEach(pos => {
        //   const spotSymbol = `${pos.symbol}USDT`;
        //   positionSymbols.add(spotSymbol);
        // });

        // 添加合约持仓的交易对
        response.data.futures.forEach(pos => {
          positionSymbols.add(pos.symbol);
        });
        response.data.bybit_futures.forEach(pos => {
          positionSymbols.add(pos.symbol);
        });

        // 更新交易对列表，添加持仓中的交易对
        setExtendedTradingPairs(prev => {
          // 创建一个 Map 来存储所有交易对，使用 symbol 作为键
          const pairsMap = new Map(prev.map(p => [p.symbol, p]));

          // 添加新的交易对
          for (const symbol of positionSymbols) {
            if (!pairsMap.has(symbol)) {
              pairsMap.set(symbol, {
                symbol,
                name: `${symbol.replace('USDT', '')}/USDT`
              });
            }
          }

          // 将 Map 转换回数组
          return Array.from(pairsMap.values());
        });
      }
    } catch (error) {
      console.error('获取账户持仓信息失败:', error);
    }
  }, []);

  // 监听 URL 参数变化
  useEffect(() => {
    if (urlSymbol) {
      setCurrentPair(urlSymbol);
    }
    if (urlType) {
      setType(urlType);
    }
  }, [urlSymbol, urlType]);

  // 组件挂载时获取持仓信息
  useEffect(() => {
    fetchAccountPositions();
  }, [fetchAccountPositions]);

  // 使用扩展后的交易对列表替代原来的 TRADING_PAIRS
  return (
    <Card
      title="市场行情"
      extra={
        <>

        </>
      }
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}
    >
      <div style={{ 
        marginBottom: 16,
        display: 'flex',
        gap: '12px',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Select
            value={currentPair}
            style={{ width: 110 }}
            onChange={(value) => setCurrentPair(value)}
          >
            {extendedTradingPairs.map(pair => (
            <Select.Option key={pair.symbol} value={pair.symbol}>
              {pair.name}
            </Select.Option>
          ))}
          </Select>
          <Select
            value={interval}
            style={{ width: 70 }}
            onChange={(value) => setInterval(value)}
          >
            <Select.Option value="1m">1m</Select.Option>
            <Select.Option value="5m">5m</Select.Option>
            <Select.Option value="15m">15m</Select.Option>
            <Select.Option value="30m">30m</Select.Option>
            <Select.Option value="1h">1h</Select.Option>
            <Select.Option value="4h">4h</Select.Option>
            <Select.Option value="1d">1d</Select.Option>
          </Select>
          {type && <Select
            value={type}
            style={{ width: 100 }}
            onChange={(value) => setType(value)}
          >
            <Select.Option value="binance_futures">币安合约</Select.Option>
            <Select.Option value="bybit_futures">Bybit合约</Select.Option>
            <Select.Option value="spot">币安现货</Select.Option>
          </Select>}
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {type && type === 'binance_futures' && <OrderButtons symbol={currentPair} leverage={config?.futures_leverage || 5} />}
          {type && type === 'bybit_futures' && <BybitOrderButtons symbol={currentPair} leverage={config?.futures_leverage || 5} />}
        </div>
      </div>
      <div style={{
        width: '100%',
        height: 'calc(100vh - 200px)',
        minHeight: '500px',
        overflow: 'hidden'
      }}>
        <Card
          title=""
          size="small"
          style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
          bodyStyle={{
            flex: 1,
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          <div style={{
            width: '100%',
            flex: 1,
            position: 'relative',
            minHeight: 0,
            overflow: 'hidden'
          }}>
            <KlineChart
              symbol={currentPair}
              interval={interval}
              type={type ? type : 'binance_futures'}
            />
          </div>
        </Card>
      </div>
    </Card>
  );
};