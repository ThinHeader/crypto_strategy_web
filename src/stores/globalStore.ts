import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface SymbolInfo {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  pricePrecision: number;
  quantityPrecision: number;
  minPrice: string;
  tickSize: string;
  minQty: string;
  status: string;
}

interface GlobalState {
  // 全局配置
  config: {
    theme: 'light' | 'dark';
    // ... 其他配置
  };
  updateConfig: (config: Partial<GlobalState['config']>) => void;
  // 初始化方法
  initializeApp: () => Promise<void>;
  // 现货币对信息
  spotSymbolsInfo: Record<string, SymbolInfo>;
  // 合约币对信息
  futuresSymbolsInfo: Record<string, SymbolInfo>;
  // bybit币对信息
  bybitSymbolsInfo: Record<string, SymbolInfo>;
}

// 初始化状态
const initialState = {
  config: {
    theme: 'dark',
  },
  spotSymbolsInfo: {} as Record<string, SymbolInfo>,
  futuresSymbolsInfo: {},
  bybitSymbolsInfo: {},
} as GlobalState;

export const useGlobalStore = create<GlobalState>()(
  devtools(
    (set, get) => {
      return {
        spotSymbolsInfo: {},
        futuresSymbolsInfo: {},
        config: {
          theme: 'dark',
        },
        bybitSymbolsInfo: {},
        setBybitSymbolsInfo: (info) => set({ bybitSymbolsInfo: info }),
        setSpotSymbolsInfo: (info) => set({ spotSymbolsInfo: info }),
        setFuturesSymbolsInfo: (info) => set({ futuresSymbolsInfo: info }),

        updateConfig: (newConfig) =>
          set((state) => ({
            config: { ...state.config, ...newConfig }
          })),

        initializeApp: async () => {
          try {
            // 获取现货和合约信息
            const [exchangeInfoResponse, futuresExchangeInfo] = await Promise.all([
              fetch('https://api.binance.com/api/v3/exchangeInfo'),
              fetch('https://fapi.binance.com/fapi/v1/exchangeInfo')  // 合约信息
            ]);

            const [exchangeData, futuresData] = await Promise.all([
              exchangeInfoResponse.json(),
              futuresExchangeInfo.json()
            ]);
            // 创建合约交易对映射
            const futuresSymbolsInfo: Record<string, SymbolInfo> = {};
            // console.log("futuresData:", futuresData);
            futuresData.symbols.filter((info: any) => info.quoteAsset === 'USDT')
              .forEach((info: any) => {
                futuresSymbolsInfo[info.symbol] = {
                  symbol: info.symbol,
                  baseAsset: info.baseAsset,
                  quoteAsset: 'USDT',
                  pricePrecision: info.pricePrecision,
                  quantityPrecision: info.quantityPrecision,
                  minPrice: info.filters.find((f: any) => f.filterType === 'PRICE_FILTER')?.minPrice || '0',
                  tickSize: info.filters.find((f: any) => f.filterType === 'PRICE_FILTER')?.tickSize || '0',
                  minQty: info.filters.find((f: any) => f.filterType === 'LOT_SIZE')?.minQty || '0',
                  status: info.status,
                };
              });
            // console.log("futures mapping:", futuresSymbolsInfo);
            set({ futuresSymbolsInfo: futuresSymbolsInfo });
            const symbolsInfo: Record<string, SymbolInfo> = {};

            // 处理现货交易对信息
            // console.log("exchangeData:", exchangeData);
            exchangeData.symbols
              .filter((symbol: any) => symbol.quoteAsset === 'USDT')
              .forEach((symbol: any) => {
                const spotSymbol = symbol.symbol;

                symbolsInfo[spotSymbol] = {
                  symbol: spotSymbol,
                  baseAsset: symbol.baseAsset,
                  quoteAsset: symbol.quoteAsset,
                  pricePrecision: symbol.quoteAssetPrecision,
                  quantityPrecision: symbol.baseAssetPrecision,
                  minPrice: symbol.filters.find((f: any) => f.filterType === 'PRICE_FILTER')?.minPrice || '0',
                  tickSize: symbol.filters.find((f: any) => f.filterType === 'PRICE_FILTER')?.tickSize || '0',
                  minQty: symbol.filters.find((f: any) => f.filterType === 'LOT_SIZE')?.minQty || '0',
                  status: symbol.status,
                };
              });

            // console.log('symbolsInfo mapping:', symbolsInfo);
            set({ spotSymbolsInfo: symbolsInfo });
          } catch (error) {
            console.error('Failed to initialize app:', error);
          }
        },
      };
    },
    { name: 'global-store' }
  )
); 