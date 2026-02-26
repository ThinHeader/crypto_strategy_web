import React from 'react';
import { Button, message, Modal } from 'antd';
import styled from 'styled-components';
import { orderApi, FuturesOrderRequest } from '../services/orderApi';

interface OrderModalProps {
  symbol: string;
  isVisible: boolean;
  onClose: () => void;
}

const StyledButton = styled(Button)`
  &.buy-button {
    background-color: rgba(0, 200, 83, 0.8);
    border-color: #00C853;
    color: white;
    margin: 5px;
    &:hover {
      background-color: rgba(0, 184, 72, 0.9);
      border-color: #00B848;
    }
  }
  
  &.sell-button {
    background-color: rgba(255, 59, 48, 0.8);
    border-color: #FF3B30;
    color: white;
    margin: 5px;
    &:hover {
      background-color: rgba(255, 59, 48, 0.9);
      border-color: #FF3B30;
    }
  }
`;

const ButtonContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-top: 20px;
`;

const OrderModal: React.FC<OrderModalProps> = ({ symbol, isVisible, onClose }) => {
  const handleOrder = async (type: 'buy' | 'sell', amount: number) => {
    try {
      const orderRequest: FuturesOrderRequest = {
        symbol: symbol,
        quote_amount: Number(amount),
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
      }
      onClose();
    } catch (err) {
      console.error('Request failed:', err);
      message.error('下单失败');
    }
  };

  const getLocalSettings = () => {
    const savedSettings = localStorage.getItem('localSettings');
    if (savedSettings) {
      return JSON.parse(savedSettings);
    }
    return { primaryPosition: 100, secondaryPosition: 200 }; // 默认值
  };

  const { primaryPosition, secondaryPosition } = getLocalSettings();

  return (
    <Modal
      title={`${symbol} 交易`}
      open={isVisible}
      onCancel={onClose}
      footer={null}
    >
      <ButtonContainer>
        <div>
          <StyledButton
            className="buy-button"
            onClick={() => handleOrder('buy', primaryPosition)}
          >
            {primaryPosition} USDT
          </StyledButton>
          <StyledButton
            className="buy-button"
            onClick={() => handleOrder('buy', secondaryPosition)}
          >
            {secondaryPosition} USDT
          </StyledButton>
        </div>
        <div>
          <StyledButton
            className="sell-button"
            onClick={() => handleOrder('sell', primaryPosition)}
          >
            {primaryPosition} USDT
          </StyledButton>
          <StyledButton
            className="sell-button"
            onClick={() => handleOrder('sell', secondaryPosition)}
          >
            {secondaryPosition} USDT
          </StyledButton>
        </div>
      </ButtonContainer>
    </Modal>
  );
};

export default OrderModal;
