import React from 'react';
import { Button, message } from 'antd';
import styled from 'styled-components';
import { orderApi, FuturesOrderRequest, StrategyOrder, TakeProfitStrategy, TakeProfitType } from '../services/orderApi';
import { LocalSettings } from '../types/localSetting';

const StyledButton = styled(Button)`
  &.buy-button {
    background-color: rgba(0, 200, 83, 0.8);
    border-color: #00C853;
    color: white;
    margin: 1px;
    padding: 0 2px;
    height: 40px;  // 增加按钮高度
    font-size: 18px;  // 增加字体大小
    min-width: 60px;  // 适当增加最小宽度
    position: relative;
    box-shadow: 0 0 5px rgba(0, 200, 83, 0.5);
    border-width: 2px;
    
    // 币安标识 - 添加一个小标记
    &::after {
      content: 'BN';
      position: absolute;
      top: -8px;
      right: -2px;
      font-size: 10px;
      background-color: #F0B90B; // 币安黄色
      color: white;
      border-radius: 4px;
      padding: 0 3px;
      line-height: 14px;
      font-weight: bold;
    }
    
    &:hover {
      background-color: rgba(0, 184, 72, 0.9);
      border-color: #00B848;
      color: white;
      box-shadow: 0 0 8px rgba(0, 200, 83, 0.7);
    }
  }
  
  &.sell-button {
    background-color: rgba(255, 59, 48, 0.8);
    border-color: #FF3B30;
    color: white;
    margin: 1px;
    padding: 0 2px;
    height: 40px;  // 增加按钮高度
    font-size: 18px;  // 增加字体大小
    min-width: 60px;  // 适当增加最小宽度
    position: relative;
    box-shadow: 0 0 5px rgba(255, 59, 48, 0.5);
    border-width: 2px;
    
    // 币安标识 - 添加一个小标记
    &::after {
      content: 'BN';
      position: absolute;
      top: -8px;
      right: -2px;
      font-size: 10px;
      background-color: #F0B90B; // 币安黄色
      color: white;
      border-radius: 4px;
      padding: 0 3px;
      line-height: 14px;
      font-weight: bold;
    }
    
    &:hover {
      background-color: rgba(255, 59, 48, 0.9);
      border-color: #FF3B30;
      color: white;
      box-shadow: 0 0 8px rgba(255, 59, 48, 0.7);
    }
  }
`;

const ButtonGroup = styled.span`
  display: inline-flex;
  align-items: center;
  margin-right: 2px;
  gap: 2px;
`;

interface OrderButtonsProps {
  symbol: string;
  leverage: number;
}

const OrderButtons: React.FC<OrderButtonsProps> = ({ symbol, leverage }) => {
  const handleOrder = async (type: 'buy' | 'sell', amount: number) => {
    try {
      const orderRequest: FuturesOrderRequest = {
        symbol: symbol,
        quote_amount: Number(amount)*leverage,
        side: type.toUpperCase(),
        order_type: 'MARKET',
        position_side: type === 'buy' ? 'LONG' : 'SHORT'
      };

      const response = await orderApi.placeFuturesOrder(orderRequest);
      if (response.data.data.error) {
        console.error('Error:', response.data.data?.error);
        message.error("下单失败：" + response.data.data?.error.msg || "未知错误")
      } else {
        console.log('Success:', response.data.data?.result);
        message.success(`${symbol} ${type.toUpperCase()} ${amount}USDT 下单成功`);
        let amountNum = response.data.data?.result.origQty;
        let updateTime = response.data.data?.result.updateTime;
        let localPrices = localStorage.getItem('newsPanelPrices');
        let currentPrice = 0.001;
        if (localPrices) {
          let prices = JSON.parse(localPrices);
          currentPrice = prices.futures?.[symbol];
        }
        if (stopLossEnabled) {
          let takeProfitStrategies: TakeProfitStrategy[] = [];
          if (Number(takeProfitTime)>0) {
            let timeBased = {
              strategy_type: TakeProfitType.TimeBased,
              time_seconds: Number(takeProfitTime)
            } as TakeProfitStrategy;
            console.log('timeBased', timeBased);
            takeProfitStrategies.push(timeBased);
          }
          if (Number(trailingStopLoss)>0.0) {
            let trailing = {
              strategy_type: TakeProfitType.TrailingStopLoss,
              trailing_rate: Number(trailingStopLoss)
            } as TakeProfitStrategy;
            console.log('trailing', trailing);
            takeProfitStrategies.push(trailing);
          }
          if (Number(targetPercentage)>0.0) {
            let target = {
              strategy_type: TakeProfitType.PercentageBased,
              target_percentage: Number(targetPercentage)
            } as TakeProfitStrategy;
            console.log('target', target);
            takeProfitStrategies.push(target);
          }
          const res = await orderApi.placeStrategyOrder({
            symbol: symbol,
            price: currentPrice,
            side: type.toUpperCase(),
            news_id: '0',
            news_title: '手动下单',
            news_source: '手动下单',
            time: updateTime,
            amount: Number(amountNum),
            market_type: 'futures',
            take_profit_strategies: takeProfitStrategies,
            futures_stop_loss_percentage: Number(futures_stop_loss_percentage),
            target_market: 'binance-futures',
          } as StrategyOrder);
          console.log('placeStrategyOrder Success:', res);
        }
      }
    } catch (err) {
      console.error('Request failed:', err);
      message.error('下单失败');
    }
  };

  const getLocalSettings = () => {
    const savedSettings = JSON.parse(localStorage.getItem('localSettings') || '{}') as LocalSettings;
    if (savedSettings) {
      return savedSettings;
    }
    return { primaryPosition: 10, secondaryPosition: 20, thirdPosition: 100, fourthPosition: 200, stopLossEnabled: false, targetPercentage: 0.0, trailingStopLoss: 0.0, takeProfitTime: 0, futures_stop_loss_percentage: 0.2 }; // 修改默认值为10和20
  };

  const { primaryPosition, secondaryPosition, thirdPosition, fourthPosition, stopLossEnabled, targetPercentage, trailingStopLoss, takeProfitTime, futures_stop_loss_percentage } = getLocalSettings();

  return (
    <ButtonGroup>
      <StyledButton
        className="buy-button"
        onClick={() => handleOrder('buy', primaryPosition)}
      >
        {primaryPosition}
      </StyledButton>
      <StyledButton
        className="buy-button"
        onClick={() => handleOrder('buy', secondaryPosition)}
      >
        {secondaryPosition}
      </StyledButton>
      <StyledButton
        className="buy-button"
        onClick={() => handleOrder('buy', thirdPosition)}
      >
        {thirdPosition}
      </StyledButton>
      <StyledButton
        className="buy-button"
        onClick={() => handleOrder('buy', fourthPosition)}
      >
        {fourthPosition}
      </StyledButton>
      <StyledButton
        className="sell-button"
        onClick={() => handleOrder('sell', primaryPosition)}
      >
        {primaryPosition}
      </StyledButton>
      <StyledButton
        className="sell-button"
        onClick={() => handleOrder('sell', secondaryPosition)}
      >
        {secondaryPosition}
      </StyledButton>
      <StyledButton
        className="sell-button"
        onClick={() => handleOrder('sell', thirdPosition)}
      >
        {thirdPosition}
      </StyledButton>
      <StyledButton
        className="sell-button"
        onClick={() => handleOrder('sell', fourthPosition)}
      >
        {fourthPosition}
      </StyledButton>
    </ButtonGroup>
  );
};

export default OrderButtons;