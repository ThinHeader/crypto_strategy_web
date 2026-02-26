import { api } from './authApi';

// 定义接口
export interface AccountBalances {
  spot: {
    free: string;
    locked: string;
    total: string;
  };
  futures: {
    free: string;
    locked: string;
    total: string;
    unrealized_profit: string;
  };
  bybit: {
    free: string;
    locked: string;
    total: string;
    unrealized_profit: string;
  }
}

export interface AccountPositions {
  spot: Array<{
    symbol: string;
    positionAmt: string;
    lockedAmt: string;
    entryPrice: string;
    markPrice: string;
    unRealizedProfit: string;
  }>;
  futures: Array<{
    symbol: string;
    positionAmt: string;
    entryPrice: string;
    markPrice: string;
    unRealizedProfit: string;
    liquidationPrice: string;
    leverage: string;
    marginType: string;
    positionSide: string;
  }>;
  bybit_futures: Array<{
    symbol: string;
    positionAmt: string;
    entryPrice: string;
    markPrice: string;
    unRealizedProfit: string;
    liquidationPrice: string;
    leverage: string;
    marginType: string;
    positionSide: string;
  }>;
  spot_to_news?: Record<string, Array<{
    symbol: string;
    price: number;
    side: string;
    news_id: string;
    news_title: string;
    news_source: string;
    amount: number;
    take_profit_time: number;
    take_profit_time_util: number;
    take_profit_percentage: number;
    take_profit_price: number;
    market_type: string;
  }>>;
  futures_to_news?: Record<string, Array<{
    symbol: string;
    price: number;
    side: string;
    news_id: string;
    news_title: string;
    news_source: string;
    amount: number;
    take_profit_time: number;
    take_profit_time_util: number;
    take_profit_percentage: number;
    take_profit_price: number;
    market_type: string;
  }>>;
}

// API 方法
export const accountApi = {
  getBalances: () => 
    api.get<{ success: boolean; data: AccountBalances }>('/account/balances'),
    
  getPositions: () => 
    api.get<{ success: boolean; data: AccountPositions }>('/account/positions'),

  syncAccountData: () =>
    api.post<{ success: boolean; data: AccountPositions }>('/account/sync'),
};
