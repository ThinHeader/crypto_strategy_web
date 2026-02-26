import { api } from './authApi';
import type { Config } from '../types/config';

export const configApi = {
  getConfig: () => 
    api.get<{ success: boolean; data: Config }>('/config'),
    
  updateConfig: (updates: Partial<Config>) =>
    api.put<{ success: boolean; data: Config }>('/config', updates),
    
  getConfigValue: (key: string) =>
    api.get<{ success: boolean; data: any }>(`/config/${key}`),
}; 