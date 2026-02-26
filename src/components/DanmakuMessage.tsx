import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styled from '@emotion/styled';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';

interface TradeMessage {
  type: 'OPEN' | 'CLOSE' | 'ALERT' | 'SIGNAL';
  symbol: string;
  [key: string]: any;
}

interface DanmakuProps {
  message: string;
  onComplete: () => void;
  lane: number;
}

// 随机生成样式配置
const getRandomStyle = () => {
  const styles = [
    {
      fontSize: '14px',
      color: '#FFFFFF',
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
    },
    {
      fontSize: '16px',
      color: '#D4AF37',
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      fontWeight: 'bold',
    },
    {
      fontSize: '15px',
      color: '#FFFFFF',
      backgroundColor: 'rgba(212, 175, 55, 0.3)',
      border: '1px solid rgba(212, 175, 55, 0.5)',
    }
  ];
  return styles[Math.floor(Math.random() * styles.length)];
};

const DanmakuWrapper = styled(motion.div)<{ customStyle: ReturnType<typeof getRandomStyle> }>`
  position: fixed;
  padding: 8px 20px;
  border-radius: 12px;
  white-space: nowrap;
  pointer-events: auto;
  z-index: 1000;
  font-size: ${props => props.customStyle.fontSize};
  color: ${props => props.customStyle.color};
  background-color: ${props => props.customStyle.backgroundColor};
  ${props => props.customStyle.border ? `border: ${props.customStyle.border};` : ''}
  ${props => props.customStyle.fontWeight ? `font-weight: ${props.customStyle.fontWeight};` : ''}
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(3px);
  cursor: pointer;
  transition: transform 0.1s ease;
  border: 2px solid rgba(255, 255, 255, 0.15);
  
  &:hover {
    transform: scale(1.02);
    border-color: rgba(255, 255, 255, 0.3);
  }
  
  &:active {
    transform: scale(0.98);
  }
`;

const DanmakuTrade = styled.div`
  display: flex;
  gap: 12px;
  align-items: center;
  
  > span {
    padding: 2px 4px;
  }
`;

const TypeOpen = styled.span`
  color: #00b07c;
  font-weight: bold;
`;

const TypeClose = styled.span`
  color: #ff4d4f;
  font-weight: bold;
`;

const SideLong = styled.span`
  color: #00b07c;
`;

const SideShort = styled.span`
  color: #ff4d4f;
`;

const PnlProfit = styled.span`
  color: #00b07c;
`;

const PnlLoss = styled.span`
  color: #ff4d4f;
`;

const Symbol = styled.span`
  font-weight: bold;
`;

export const DanmakuMessage: React.FC<DanmakuProps> = ({ message, onComplete, lane }) => {
  const [width, setWidth] = useState(window.innerWidth);
  const [customStyle] = useState(getRandomStyle());
  const [isPaused, setIsPaused] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 调整弹幕垂直位置：
  // 1. 从窗底部向上 100px 作为最底行
  // 2. 行间距增加到 60px
  // 3. lane 参数确保只使用 0,1,2 三行
  const laneNumber = lane % 2;  // 确保只有两行
  const verticalPosition = window.innerHeight - (100 + laneNumber * 60);
  // 增加基础 z-index 值，确保弹幕始终在其他元素之上
  const zIndex = 9000 - laneNumber;  // 使用更大的基础值

  const parsedMessage = JSON.parse(message) as TradeMessage;
  
  // 添加消息有效性检查
  const getMessageContent = () => {
    if (!parsedMessage || !parsedMessage.type || !parsedMessage.symbol) {
      return null;  // 如果消息无效，返回 null
    }

    switch (parsedMessage.type) {
      case 'OPEN':
        return (
          <DanmakuTrade>
            <TypeOpen>开仓</TypeOpen>
            <Symbol>{parsedMessage.symbol}</Symbol>
            {parsedMessage.side === 'LONG' ? 
              <SideLong>做多</SideLong> : 
              <SideShort>做空</SideShort>
            }
            <span className="price">${parsedMessage.price}</span>
            <span className="size">{parsedMessage.size}张</span>
            <span className="leverage">{parsedMessage.leverage}</span>
          </DanmakuTrade>
        );
      case 'CLOSE':
        return (
          <DanmakuTrade>
            <TypeClose>平仓</TypeClose>
            <Symbol>{parsedMessage.symbol}</Symbol>
            {parsedMessage.pnl?.startsWith('+') ? 
              <PnlProfit>+{parsedMessage.pnl} ({parsedMessage.roi})</PnlProfit> : 
              <PnlLoss>-{parsedMessage.pnl} ({parsedMessage.roi})</PnlLoss>
            }
          </DanmakuTrade>
        );
      default:
        return null;  // 对于未知类型的消息，返回 null
    }
  };

  const content = getMessageContent();
  if (!content) {
    onComplete();  // 如果没有有效内容，直接触发完成回调
    return null;
  }

  const handleClick = () => {
    const parsedMessage = JSON.parse(message) as TradeMessage;
    const formattedSymbol = parsedMessage.symbol.replace('/', '');
    
    if (location.pathname === '/market') {
      // 如果已经在行情页面，只更新 URL 参数
      setSearchParams({ symbol: formattedSymbol });
    } else {
      // 如果不在行情页面，进行导航
      navigate(`/market?symbol=${formattedSymbol}`);
    }
  };

  return (
    <AnimatePresence onExitComplete={onComplete}>
      <DanmakuWrapper
        customStyle={customStyle}
        initial={{ x: width, opacity: 0 }}
        animate={{ 
          x: isPaused ? "auto" : -width,
          opacity: 1
        }}
        exit={{ opacity: 0 }}
        transition={{
          x: { 
            duration: 15, 
            ease: 'linear'
          },
          opacity: { duration: 0.5 }
        }}
        style={{ 
          top: `${verticalPosition}px`,
          zIndex: zIndex,
          filter: 'drop-shadow(0 0 2px rgba(0,0,0,0.5))'
        }}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onClick={handleClick}
      >
        {content}
      </DanmakuWrapper>
    </AnimatePresence>
  );
}; 