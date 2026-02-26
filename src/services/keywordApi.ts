import { api } from './authApi';
import type { Keyword, KeywordType } from '../types/keyword';

export const keywordApi = {
  list: (type?: KeywordType) => api.get('/keywords', { params: { type } }),
  create: (data: Partial<Keyword>) => api.post('/keywords', data),
  update: (id: string, data: Partial<Keyword>) => api.put(`/keywords/${id}`, data),
  delete: (id: string) => api.delete(`/keywords/${id}`),
  filter: (data: { text: string; patterns: string[] }) => 
    api.post('/keywords/filter', data),
  batchUpdate: (updates: { id: string; data: Partial<Keyword> }[]) => {
    console.log('Calling API: POST /keywords/batch', updates);
    return api.post('/keywords/batch', { updates });
  }
}; 