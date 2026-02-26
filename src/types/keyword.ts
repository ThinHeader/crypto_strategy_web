export enum KeywordType {
  News = 'news',
  Trade = 'trade'
}

export enum TradeDirection {
  Long = 'long',
  Short = 'short',
  Ignore = 'ignore'
}

export enum TakeProfitType {
  TimeBased = 'time_based',
  PercentageBased = 'percentage_based',
  TrailingStopLoss = 'trailing_stop_loss'
}

export interface TakeProfitStrategy {
  strategy_type: TakeProfitType;
  time_seconds?: number;
  target_percentage?: number;
  percentage?: number;
  trailing_rate?: number;
}

export interface TradeKeywordConfig {
  name: string; // 新增交易关键词名称
  direction: TradeDirection;
  position_size: number;
  futures_stop_loss_percentage: number;
  binance_priority: boolean;
  spot_position_size?: number;
  futures_position_size?: number;
  bybit_futures_position_size?: number;
  take_profit_strategies: TakeProfitStrategy[];
}

export interface Keyword {
  id?: string;
  name: string;
  keyword_type: KeywordType;
  trade_keywords: TradeKeywordConfig[]; // 关联交易关键词组
  created_at?: string;
  updated_at?: string;
}

export interface CreateKeyword {
  name: string;
  keyword_type: KeywordType;
  trade_keywords: TradeKeywordConfig[];
  created_at?: string;
  updated_at?: string;
}

export interface UpdateKeyword {
  name?: string;
  keyword_type?: KeywordType;
  trade_keywords?: TradeKeywordConfig[];
  created_at?: string;
  updated_at?: string;
}