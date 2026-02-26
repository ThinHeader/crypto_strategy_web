import React from 'react';
import { DanmakuMessage } from './DanmakuMessage';
import { useDanmakuStore } from '../store/danmakuStore';

export const DanmakuContainer: React.FC = () => {
  const { messages, removeMessage } = useDanmakuStore();

  return (
    <>
      {messages.map((msg) => (
        <DanmakuMessage
          key={msg.id}
          message={msg.content}
          lane={msg.lane}
          onComplete={() => removeMessage(msg.id)}
        />
      ))}
    </>
  );
}; 