import { create } from 'zustand';
import { keywordApi } from '../services/keywordApi';
import type { Keyword } from '../types/keyword';
import { message } from 'antd';

interface KeywordStore {
  keywords: Keyword[];
  loading: boolean;
  error: string | null;
  fetchKeywords: () => Promise<void>;
  createKeyword: (data: Partial<Keyword>) => Promise<void>;
  updateKeyword: (id: string, data: Partial<Keyword>) => Promise<void>;
  deleteKeyword: (id: string) => Promise<void>;
  batchUpdateKeywords: (updates: Array<[string, Partial<Keyword>]>) => Promise<void>;
}

export const useKeywordStore = create<KeywordStore>((set) => ({
  keywords: [],
  loading: false,
  error: null,
  fetchKeywords: async () => {
    console.log('fetchKeywords started');
    set({ loading: true });
    try {
      const response = await keywordApi.list();
      console.log('fetchKeywords raw response:', response);
      
      const keywordsData = response.data.data || [];
      const keywordsWithId = keywordsData.map((keyword: any) => ({
        id: keyword._id.$oid,
        name: keyword.name,
        keyword_type: keyword.keyword_type,
        trade_keywords: keyword.trade_keywords.map((tradeKeyword: any) => ({
          name: tradeKeyword.name,
          direction: tradeKeyword.direction,
          position_size: tradeKeyword.position_size,
          spot_position_size: tradeKeyword.spot_position_size,
          bybit_futures_position_size: tradeKeyword.bybit_futures_position_size,
          take_profit_strategies: tradeKeyword.take_profit_strategies.map((strategy: any) => ({
            strategy_type: strategy.strategy_type,
            time_seconds: strategy.time_seconds,
            percentage: strategy.percentage,
            target_percentage: strategy.target_percentage,
            trailing_rate: strategy.trailing_rate
          })),
          futures_stop_loss_percentage: tradeKeyword.futures_stop_loss_percentage,
          binance_priority: tradeKeyword.binance_priority,
        })),
        created_at: keyword.created_at,
        updated_at: keyword.updated_at
      }));
      
      console.log('Processed keywords:', keywordsWithId);
      set({ keywords: keywordsWithId, error: null });
    } catch (error) {
      console.error('fetchKeywords error:', error);
      set({ error: '获取关键词列表失败' });
    } finally {
      set({ loading: false });
    }
  },
  createKeyword: async (data) => {
    try {
      const response = await keywordApi.create(data);
      set(state => ({
        keywords: [...state.keywords, response.data.data],
        error: null
      }));
    } catch (error) {
      set({ error: '创建关键词失败' });
      throw error;
    }
  },
  updateKeyword: async (id, data) => {
    try {
      const response = await keywordApi.update(id, data);
      set(state => ({
        keywords: state.keywords.map(keyword => 
          keyword.id === id ? response.data.data : keyword
        ),
        error: null
      }));
    } catch (error) {
      set({ error: '更新关键词失败' });
      throw error;
    }
  },
  deleteKeyword: async (id) => {
    try {
      await keywordApi.delete(id);
      set(state => ({
        keywords: state.keywords.filter(keyword => keyword.id !== id),
        error: null
      }));
    } catch (error) {
      set({ error: '删除关键词失败' });
      throw error;
    }
  },
  batchUpdateKeywords: async (updates) => {
    try {
      await keywordApi.batchUpdate(updates.map(([id, data]) => ({ id, data })));
      await useKeywordStore.getState().fetchKeywords();
      message.success('批量更新关键词成功');
    } catch (error) {
      console.error('batchUpdateKeywords error:', error);
      message.error('批量更新关键词失败');
      throw error;
    }
  },
}));