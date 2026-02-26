export interface Config {
  mongodb_uri: string;
  database_name: string;
  binance_api_key: string;
  binance_api_secret: string;
  use_testnet: boolean;
  server_port: number;
  spot_switch: boolean;
  single_position_switch: boolean;
  futures_switch: boolean;
  bybit_switch: boolean;
  stop_loss_percentage: number;
  futures_stop_loss_percentage: number;
  default_position_size: number;
  default_futures_position_size: number;
  futures_leverage: number;
  map_keyword_switch: boolean;
  lock_interval: number;
  spot_slippage: number;
  futures_slippage: number;
  order_retry_count: number;
  order_retry_interval: number;
  order_retry_seconds: number;
}