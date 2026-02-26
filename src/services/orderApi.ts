import { api } from './authApi';

// Order request interfaces
export interface SpotOrderRequest {
  symbol: string;
  quote_amount: number;  // USDT amount
  side: string;         // "BUY" or "SELL"
  order_type: string;   // "LIMIT" or "MARKET"
  price?: string;       // Required for LIMIT orders
}

export interface FuturesOrderRequest {
  symbol: string;
  quote_amount: number;
  side: string;        // "BUY" or "SELL"
  order_type: string;  // "LIMIT" or "MARKET"
  price?: string;      // Required for LIMIT orders
  reduce_only?: boolean;
  position_side?: string;  // "LONG" or "SHORT"
}

export interface CancelOrderRequest {
  symbol: string;
  order_id?: string;
  orig_client_order_id?: string;
}

export interface FuturesError {
  code: number;
  msg: string;
}

// New interface for futures order response
export interface FuturesOrderResponse {
  orderId: number;
  symbol: string;
  status: string;
  clientOrderId: string;
  price: string;
  avgPrice: string;
  origQty: string;
  executedQty: string;
  cumQty: string;
  cumQuote: string;
  timeInForce: string;
  type: string;
  reduceOnly: boolean;
  closePosition: boolean;
  side: string;
  positionSide: string;
  stopPrice: string;
  workingType: string;
  priceProtect: boolean;
  origType: string;
  priceMatch: string;
  selfTradePreventionMode: string;
  goodTillDate: number;
  updateTime: number;
}

// 添加一个新的响应接口
export interface FuturesOrderApiResponse {
  status: number;
  result?: FuturesOrderResponse;
  error?: FuturesError;
}

// 合约操作：开仓、平仓、减仓
export interface FuturesPositionRequest {
  symbol: string;
  side: string;
  order_type: string;
  quantity: string;
  price?: string;
  reduce_only?: boolean;
  position_side?: string;
}

// 现货操作：买卖
export interface SpotPositionRequest {
  symbol: string;
  side: string;
  order_type: string;
  quantity: string;
  price?: string;
}

// 修改杠杆
export interface ChangeLeverageRequest {
  symbol: string;
  leverage: number;
}

// Add LeverageBracket interface
export interface LeverageBracket {
  symbol: string;
  maxLeverage: number;
  brackets: {
    bracket: number;
    initialLeverage: number;
    notionalCap: number;
    notionalFloor: number;
    maintMarginRatio: number;
    cum: number;
  }[];
}

// 添加策略订单接口
export interface StrategyOrder {
  symbol: string;
  price: number;
  side: string;
  news_id: string;
  news_title: string;
  news_source: string;
  time: number;
  amount: number;
  market_type: string;
  stop_loss_price?: number;
  take_profit_strategies?: TakeProfitStrategy[];
  target_market?: string;
  futures_stop_loss_percentage?: number;  // 0.2代表 20%
}
// 首先需要定义 TakeProfitType 枚举
export enum TakeProfitType {
  TimeBased = 'time_based',           // 定时止盈
  PercentageBased = 'percentage_based', // 百分比止盈
  TrailingStopLoss = 'trailing_stop_loss'    // 追踪止盈
}

// TakeProfitStrategy 接口定义
export interface TakeProfitStrategy {
  strategy_type: TakeProfitType;
  time_seconds?: number;      // 定时止盈时间（秒）
  target_percentage?: number; // 目标止盈比例（5.0表示5%）
  trailing_rate?: number;     // 追踪止损比例（0.1， 5）
}
export const orderApi = {
  // Place spot order
  placeSpotOrder: (orderRequest: SpotOrderRequest) =>
    api.post<{ success: boolean; data: any }>('/orders/spot', orderRequest),

  // 现货操作：买卖
  spotPosition: (orderRequest: SpotPositionRequest) =>
    api.post<{ success: boolean; data: any }>('/orders/spot/position', orderRequest),
    
  // Place futures order  
  placeFuturesOrder: (orderRequest: FuturesOrderRequest) =>
    api.post<FuturesOrderApiResponse>('/orders/futures', orderRequest),

  // 合约操作：开仓、平仓、减仓
  futuresPosition: (orderRequest: FuturesPositionRequest) =>
    api.post<FuturesOrderApiResponse>('/orders/futures/position', orderRequest),
    
  // Cancel order
  cancelOrder: (cancelRequest: CancelOrderRequest) =>
    api.post<{ success: boolean; data: any }>('/orders/cancel', cancelRequest),

  // 取消所有现货挂单
  cancelAllSpotOrders: (cancelRequest: CancelOrderRequest) =>
    api.post<{ success: boolean; data: any }>('/orders/cancel/all/spot', cancelRequest),

  // 修改杠杆
  changeLeverage: (leverageRequest: ChangeLeverageRequest) =>
    api.post<{ success: boolean; data: any }>('/orders/leverage', leverageRequest),

  // 获取杠杆信息
  getLeverageBrackets: () =>
    api.get<{ success: boolean; data: LeverageBracket[] }>('/orders/leverage/brackets'),

  // 添加策略订单方法
  placeStrategyOrder: (orderRequest: StrategyOrder) =>
    api.post<{ success: boolean; data: any }>('/orders/strategy', orderRequest),

  // Bybit下单
  placeBybitOrder: (orderRequest: BybitOrderRequest) =>
    api.post<{ success: boolean; data: any }>('/orders/bybit', orderRequest),

  // Bybit下单（quote）
  placeBybitQuoteOrder: (orderRequest: BybitQuoteOrderRequest) =>
    api.post<{ success: boolean; data: any }>('/orders/bybit/quote', orderRequest),
    
  // Bybit取消订单
  cancelBybitOrder: (cancelRequest: BybitCancelOrderRequest) =>
    api.post<{ success: boolean; data: any }>('/orders/bybit/cancel', cancelRequest),
};

// Bybit 下单请求接口
export interface BybitOrderRequest {
  category: string;
  symbol: string;
  side: string;
  order_type: string;
  qty: string;
  price?: string;
  reduce_only?: boolean;
  position_idx?: number;
  order_link_id?: string;
  stop_loss?: string;
  take_profit?: string;
  tp_trigger_by?: string;
  sl_trigger_by?: string;
  trailing_stop?: string;
}

// Bybit 取消订单请求接口
export interface BybitCancelOrderRequest {
  category: string;
  symbol: string;
  order_id?: string;
  order_link_id?: string;
}

// Bybit quote下单请求接口
export interface BybitQuoteOrderRequest {
  symbol: string;
  quote_amount: number;  // USDT金额
  side: string;         // "BUY" or "SELL"
  order_type: string;   // "LIMIT" or "MARKET"
  price?: string;       // 限价单需要
  reduce_only?: boolean;
  position_idx?: number;
  order_link_id?: string;
  stop_loss?: string;
  take_profit?: string;
  tp_trigger_by?: string;
  sl_trigger_by?: string;
  trailing_stop?: string;
}
