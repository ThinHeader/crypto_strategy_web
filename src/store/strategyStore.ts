import { create } from 'zustand';
import { strategyApi } from '../services/api';
import type { Strategy } from '../types';

interface StrategyStore {
  strategies: Strategy[];
  loading: boolean;
  error: string | null;
  fetchStrategies: () => Promise<void>;
  createStrategy: (data: Partial<Strategy>) => Promise<void>;
  updateStrategy: (id: string, data: Partial<Strategy>) => Promise<void>;
  deleteStrategy: (id: string) => Promise<void>;
  startStrategy: (id: string) => Promise<void>;
  stopStrategy: (id: string) => Promise<void>;
}

export const useStrategyStore = create<StrategyStore>((set) => ({
  strategies: [],
  loading: false,
  error: null,
  fetchStrategies: async () => {
    set({ loading: true });
    try {
      const response = await strategyApi.list();
      set({ strategies: response.data, error: null });
    } catch (error) {
      set({ error: '获取策略列表失败' });
    } finally {
      set({ loading: false });
    }
  },
  createStrategy: async (data) => {
    try {
      await strategyApi.create(data);
      set({ error: null });
    } catch (error) {
      set({ error: '创建策略失败' });
      throw error;
    }
  },
  updateStrategy: async (id, data) => {
    try {
      await strategyApi.update(id, data);
      set({ error: null });
    } catch (error) {
      set({ error: '更新策略失败' });
      throw error;
    }
  },
  deleteStrategy: async (id) => {
    try {
      await strategyApi.delete(id);
      set(state => ({
        strategies: state.strategies.filter(s => s.id !== id),
        error: null
      }));
    } catch (error) {
      set({ error: '删除策略失败' });
      throw error;
    }
  },
  startStrategy: async (id) => {
    try {
      await strategyApi.start(id);
      set(state => ({
        strategies: state.strategies.map(s =>
          s.id === id ? { ...s, status: 'running' } : s
        ),
        error: null
      }));
    } catch (error) {
      set({ error: '启动策略失败' });
      throw error;
    }
  },
  stopStrategy: async (id) => {
    try {
      await strategyApi.stop(id);
      set(state => ({
        strategies: state.strategies.map(s =>
          s.id === id ? { ...s, status: 'stopped' } : s
        ),
        error: null
      }));
    } catch (error) {
      set({ error: '停止策略失败' });
      throw error;
    }
  },
})); 