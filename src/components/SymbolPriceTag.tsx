import React, { useState, useEffect, useCallback } from 'react';
import { Tag, Tooltip } from 'antd';  // 添加 Tooltip 导入
import { coinRankApi } from '../services/coinRankApi';
import { eventBus } from '../services/eventBus';
import { useCoinStore } from '../store/coinStore';
interface SymbolPriceTagProps {
  exchange: string;
  symbol: string;
  onClick?: () => void;
  initialPrice?: number;
  currentPrice?: number;
}

const SymbolPriceTag: React.FC<SymbolPriceTagProps> = ({ exchange, symbol, onClick, initialPrice }) => {
  const [marketCap, setMarketCap] = useState<string | null>(null);
  const [currentPrice, setCurrentPrice] = useState<number | null>(initialPrice || null);
  const [priceChange, setPriceChange] = useState<number>(0);
  const { symbols_to_coins } = useCoinStore();
  // 获取市值
  const fetchMarketCap = async () => {
    const baseSymbol = symbol.replace('10000000', '').replace('1000000', '').replace('100000', '')
    .replace('10000', '').replace('1000', '').replace('100', '').replace('10', '').replace('USDT', '');
    const cap = await coinRankApi.getMarketCap(baseSymbol);
    const capValue = cap ? cap : await coinRankApi.getMarketCap(symbols_to_coins[symbol]);
    setMarketCap(capValue);
  };
  const handlePriceUpdate = useCallback((data: any) => {
    if (!data?.spot_prices || !data?.futures_prices || !data?.bybit_futures_prices) {
      console.warn('Invalid price update data:', data);
      return;
    }

    const futuresPrice = exchange === 'binance' ? data.futures_prices[symbol] : data.bybit_futures_prices[symbol];
    if (!futuresPrice) {
      console.warn(`No price data for symbol ${symbol}`);
      return;
    }

    setCurrentPrice(prevPrice => {
      if (initialPrice && futuresPrice) {
        const change = ((futuresPrice - initialPrice) / initialPrice) * 100;
        setPriceChange(change);
      }
      return futuresPrice;
    });
  }, [symbol, initialPrice]); // 添加依赖项
  useEffect(() => {
    eventBus.on('priceUpdate', handlePriceUpdate);

    return () => {
      eventBus.off('priceUpdate', handlePriceUpdate);
    };
  }, [handlePriceUpdate]);
  useEffect(() => {

    fetchMarketCap();
  }, [symbol]);

  // 处理价格更新
  useEffect(() => {
    if (initialPrice && currentPrice && initialPrice !== currentPrice) {
      const change = ((currentPrice - initialPrice) / initialPrice) * 100;
      setPriceChange(change);
    }
  }, [initialPrice, currentPrice]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: 'fit-content' }}>
      <Tag
        color="#722ed1"
        style={{
          fontSize: '14px',
          padding: '4px 12px',
          height: '28px',
          lineHeight: '20px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        onClick={onClick}
      >
        {symbol}
      </Tag>
      <div style={{ display: 'flex', gap: '4px' }}>
        <Tag color="#108ee9">
          {marketCap ? `${marketCap}` : '-'}
        </Tag>
        <Tooltip title={`${initialPrice || '-'} : ${currentPrice || '-'}`}>
          <Tag color={priceChange > 0 ? '#52c41a' : priceChange < 0 ? '#f5222d' : '#8c8c8c'}>
            {priceChange ? `${priceChange > 0 ? '+' : ''}${priceChange.toFixed(2)}%` : '-0.00%'}
          </Tag>
        </Tooltip>
      </div>
    </div>
  );
};

export default SymbolPriceTag;