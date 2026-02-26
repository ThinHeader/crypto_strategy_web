import { create } from 'zustand';
import { scriptStrategyApi } from '../services/scriptStrategyApi';
import type { ScriptStrategy, CreateScriptStrategy, UpdateScriptStrategy } from '../types/script_strategy';

interface ScriptStrategyState {
  scriptStrategies: ScriptStrategy[];
  loading: boolean;
  error: string | null;
  fetchScriptStrategies: () => Promise<void>;
  createScriptStrategy: (strategy: CreateScriptStrategy) => Promise<ScriptStrategy>;
  updateScriptStrategy: (update: UpdateScriptStrategy) => Promise<ScriptStrategy>;
  deleteScriptStrategy: (id: string) => Promise<void>;
  activateScriptStrategy: (id: string) => Promise<ScriptStrategy>;
  deactivateScriptStrategy: (id: string) => Promise<ScriptStrategy>;
}

export const useScriptStrategyStore = create<ScriptStrategyState>((set, get) => ({
  scriptStrategies: [],
  loading: false,
  error: null,
  fetchScriptStrategies: async () => {
    set({ loading: true, error: null });
    try {
      const response = await scriptStrategyApi.list();
      // 处理 MongoDB 返回的数据格式
      const strategiesData = Array.isArray(response.data) ? response.data : 
                            (response.data?.data || response.data?.items || []);
      
      const processedStrategies = strategiesData.map((strategy: any) => ({
        _id: strategy._id.$oid || strategy._id,
        name: strategy.name,
        news_keyword: strategy.news_keyword,
        script_content: strategy.script_content,
        is_active: strategy.is_active,
        created_at: strategy.created_at.$date ? 
                   new Date(parseInt(strategy.created_at.$date.$numberLong)).toISOString() : 
                   strategy.created_at,
        updated_at: strategy.updated_at.$date ? 
                   new Date(parseInt(strategy.updated_at.$date.$numberLong)).toISOString() : 
                   strategy.updated_at
      }));
      
      set({ scriptStrategies: processedStrategies, loading: false });
    } catch (error) {
      console.error('Error fetching script strategies:', error);
      set({ error: 'Failed to fetch script strategies', loading: false });
    }
  },
  createScriptStrategy: async (strategy) => {
    set({ loading: true, error: null });
    try {
      const response = await scriptStrategyApi.create(strategy);
      const newStrategy = response.data;
      set(state => ({
        scriptStrategies: [...state.scriptStrategies, newStrategy],
        loading: false
      }));
      return newStrategy;
    } catch (error) {
      console.error('Error creating script strategy:', error);
      set({ error: 'Failed to create script strategy', loading: false });
      throw error;
    }
  },
  updateScriptStrategy: async (update) => {
    set({ loading: true, error: null });
    try {
      const response = await scriptStrategyApi.update(update);
      const updatedStrategy = response.data;
      set(state => ({
        scriptStrategies: state.scriptStrategies.map(strategy =>
          strategy._id === updatedStrategy._id ? updatedStrategy : strategy
        ),
        loading: false
      }));
      return updatedStrategy;
    } catch (error) {
      console.error('Error updating script strategy:', error);
      set({ error: 'Failed to update script strategy', loading: false });
      throw error;
    }
  },
  deleteScriptStrategy: async (id) => {
    set({ loading: true, error: null });
    try {
      await scriptStrategyApi.delete(id);
      set(state => ({
        scriptStrategies: state.scriptStrategies.filter(strategy => strategy._id !== id),
        loading: false
      }));
    } catch (error) {
      console.error('Error deleting script strategy:', error);
      set({ error: 'Failed to delete script strategy', loading: false });
      throw error;
    }
  },
  activateScriptStrategy: async (id) => {
    set({ loading: true, error: null });
    try {
      const response = await scriptStrategyApi.activate(id);
      const activatedStrategy = response.data;
      set(state => ({
        scriptStrategies: state.scriptStrategies.map(strategy =>
          strategy._id === id ? activatedStrategy : strategy
        ),
        loading: false
      }));
      return activatedStrategy;
    } catch (error) {
      console.error('Error activating script strategy:', error);
      set({ error: 'Failed to activate script strategy', loading: false });
      throw error;
    }
  },
  deactivateScriptStrategy: async (id) => {
    set({ loading: true, error: null });
    try {
      const response = await scriptStrategyApi.deactivate(id);
      const deactivatedStrategy = response.data;
      set(state => ({
        scriptStrategies: state.scriptStrategies.map(strategy =>
          strategy._id === id ? deactivatedStrategy : strategy
        ),
        loading: false
      }));
      return deactivatedStrategy;
    } catch (error) {
      console.error('Error deactivating script strategy:', error);
      set({ error: 'Failed to deactivate script strategy', loading: false });
      throw error;
    }
  },
}));