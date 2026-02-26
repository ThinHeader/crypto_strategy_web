import React from 'react';
import { motion } from 'framer-motion';
import { List } from 'antd';

interface Action {
  id: string;
  time: string;
  content: string;
}

export const ActionTicker: React.FC = () => {
  // Mock data - 后期替换为实际数据
  const actions: Action[] = [
    { id: '1', time: '14:30:25', content: 'BTC/USDT 触发MA交叉，开始买入' },
    { id: '2', time: '14:28:15', content: 'ETH/USDT 达到目标价格，平仓了50%仓位' },
  ];

  return (
    <div style={{ 
      background: '#141414', 
      padding: '8px 16px',
      height: '80px',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <div style={{ 
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden',
        paddingRight: '4px',
        msOverflowStyle: 'none',
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': {
          display: 'none'
        }
      } as React.CSSProperties}>
        <List
          dataSource={actions}
          split={false}
          renderItem={(item: Action) => (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div style={{ 
                color: '#fff',
                marginBottom: '8px',
                fontSize: '14px'
              }}>
                <span style={{ color: '#666', marginRight: '8px' }}>{item.time}</span>
                {item.content}
              </div>
            </motion.div>
          )}
        />
      </div>
    </div>
  );
}; 