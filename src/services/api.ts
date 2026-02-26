import { api } from './authApi';

export const strategyApi = {
  list: () => api.get('/strategies'),
  create: (data: any) => api.post('/strategies', data),
  update: (id: string, data: any) => api.put(`/strategies/${id}`, data),
  delete: (id: string) => api.delete(`/strategies/${id}`),
  start: (id: string) => api.post(`/strategies/${id}/start`),
  stop: (id: string) => api.post(`/strategies/${id}/stop`),
};

export const backtestApi = {
  run: (strategyId: string, params: any) => api.post(`/backtest/${strategyId}`, params),
  getResult: (id: string) => api.get(`/backtest/result/${id}`),
};

export const marketApi = {
  getKlines: (symbol: string, interval: string) => api.get(`/market/klines/${symbol}/${interval}`),
  getTicker: (symbol: string) => api.get(`/market/ticker/${symbol}`),
};
export const klineApi = {
  getKlineInfo: (symbol: string, klineType: string) => api.get(`/kline/info?symbol=${symbol}&kline_type=${klineType}`),
}