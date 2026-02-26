export interface Strategy {
  id: string;
  name: string;
  status: 'running' | 'stopped';
  symbol: string;
  interval: string;
  config: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface BacktestResult {
  totalReturn: number;
  sharpeRatio: number;
  maxDrawdown: number;
  totalTrades: number;
  winRate: number;
  equityCurve: Array<{
    timestamp: string;
    equity: number;
  }>;
}

export interface MarketData {
  symbol: string;
  price: string;
  volume: string;
  timestamp: string;
} 

export interface FuturesMatch {
  symbol: string;
  binance_futures?: string;
  bybit_perps?: string;
}
