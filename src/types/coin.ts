export interface Coin {
  id?: string;
  name: string;
  spot_symbol: string;
  futures_symbol: string;
  spot_keywords: string[];
  ignore_keywords: string[];
  futures_keywords: string[];
  created_at?: string;
  updated_at?: string;
  is_blacklist: boolean;
  symbols: Array<{
    exchange: string;
    symbol: string;
  }>;
} 