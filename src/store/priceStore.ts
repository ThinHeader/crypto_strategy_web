import { create } from 'zustand';

interface PriceState {
  prices: {
    spot: Record<string, number>;
    futures: Record<string, number>;
    bybit_futures: Record<string, number>;
  };
  lastUpdateTime: number;
  updatePrices: (data: { spot_prices: Record<string, number>; futures_prices: Record<string, number>; bybit_futures_prices: Record<string, number> }) => void;
}

export const usePriceStore = create<PriceState>()((set, get) => ({
  prices: {
    spot: {},
    futures: {},
    bybit_futures: {},
  },
  lastUpdateTime: 0,
  updatePrices: (data) => {
    const now = Date.now();
    const lastUpdate = get().lastUpdateTime;
    
    // 如果距离上次更新不足1秒，则跳过
    if (now - lastUpdate < 1000) {
      return;
    }

    if (!data?.spot_prices || !data?.futures_prices) {
      console.warn('Invalid price update data:', data);
      return;
    }
    set({
      prices: {
        spot: data.spot_prices,
        futures: data.futures_prices,
        bybit_futures: data.bybit_futures_prices,
      },
      lastUpdateTime: now,
    });
  },
}));