import { api } from './authApi';
import type { ScriptStrategy, CreateScriptStrategy, UpdateScriptStrategy } from '../types/script_strategy';

export const scriptStrategyApi = {
  list: () => api.get('/script_strategies'),
  create: (data: CreateScriptStrategy) => api.post('/script_strategies', data),
  update: (update: UpdateScriptStrategy) => api.post('/script_strategies/update', update),
  delete: (id: string) => api.delete(`/script_strategies/${id}`),
  activate: (id: string) => api.post(`/script_strategies/${id}/activate`),
  deactivate: (id: string) => api.post(`/script_strategies/${id}/deactivate`),
};