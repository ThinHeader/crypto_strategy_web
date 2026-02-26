import { create } from 'zustand';
import { nanoid } from 'nanoid';

interface DanmakuMessage {
  id: string;
  content: string;
  lane: number;
}

interface DanmakuStore {
  messages: DanmakuMessage[];
  addMessage: (content: string) => void;
  removeMessage: (id: string) => void;
}

export const useDanmakuStore = create<DanmakuStore>((set) => ({
  messages: [],
  addMessage: (content: string) => {
    const id = nanoid();
    const lane = Math.floor(Math.random() * 8); // 8条弹道
    set((state) => ({
      messages: [...state.messages, { id, content, lane }],
    }));
  },
  removeMessage: (id: string) => {
    set((state) => ({
      messages: state.messages.filter((msg) => msg.id !== id),
    }));
  },
})); 