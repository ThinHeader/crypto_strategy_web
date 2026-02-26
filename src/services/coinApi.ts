import { api } from './authApi';
import type { Coin } from '../types/coin';

export const coinApi = {
  list: (params?: { name?: string }) => {
    const queryString = params?.name ? `?name=${encodeURIComponent(params.name)}` : '';
    return api.get<Coin[]>(`/coins${queryString}`);
  },
  create: (data: Partial<Coin>) => {
    console.log('Calling API: POST /coins', data);
    return api.post<Coin>('/coins', data);
  },
  update: (id: string, data: Partial<Coin>) => {
    console.log(`Calling API: PUT /coins/${id}`, data);
    return api.put<Coin>(`/coins/${id}`, data);
  },
  delete: (id: string) => {
    console.log('Calling API: DELETE /coins/${id}');
    return api.delete(`/coins/${id}`);
  },
  batchUpdate: (updates: { id: string; data: Partial<Coin> }[]) => {
    console.log('Calling API: POST /coins/batch', updates);
    return api.post('/coins/batch', { updates });
  }
}; 