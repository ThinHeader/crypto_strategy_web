import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Config } from '../types/config';
import { configApi } from '../services/configApi';

interface ConfigStore {
  config: Config | null;
  loading: boolean;
  error?: string;
  updateConfig: (config: any) => Promise<void>;
  getConfig: () => Promise<void>;
}

export const useConfigStore = create<ConfigStore>()(
  persist(
    (set) => ({
      config: null,
      loading: false,
      updateConfig: async (config) => {
        set({ loading: true });
        try {
          await configApi.updateConfig(config);
          set((state) => ({
            config: state.config ? { ...state.config, ...config } : null,
            loading: false
          }));
        } catch (error) {
          set({ error: '更新配置失败', loading: false });
          throw error;
        }
      },
      
      getConfig: async () => {
        // 如果已有缓存数据，不设置 loading 状态
        if (!useConfigStore.getState().config) {
          set({ loading: true });
        }
        try {
          const response = await configApi.getConfig();
          console.log('API Response:', response);
          
          const configData = response.data.data || response.data;
          
          set({ 
            config: configData,
            loading: false 
          });
        } catch (error) {
          set({ error: '获取配置失败', loading: false });
          throw error;
        }
      }
    }),
    {
      name: 'config-storage',
      partialize: (state) => ({ config: state.config }),
    }
  )
);