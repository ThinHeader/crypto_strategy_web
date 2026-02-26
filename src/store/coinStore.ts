import { create } from 'zustand';
import { coinApi } from '../services/coinApi';
import type { Coin } from '../types/coin';
import { message } from 'antd';
import { persist } from 'zustand/middleware';  // 添加 persist 中间件

interface CoinStore {
  coins: Coin[];
  symbols_to_coins: Record<string, string>;
  loading: boolean;
  error: string | null;
  fetchCoins: () => Promise<void>;
  createCoin: (data: Partial<Coin>) => Promise<void>;
  updateCoin: (id: string, data: Partial<Coin>) => Promise<void>;
  deleteCoin: (id: string) => Promise<void>;
  batchUpdateCoins: (updates: Array<[string, Partial<Coin>]>) => Promise<void>;
}

export const useCoinStore = create(
  persist<CoinStore>(
    (set) => ({
      coins: [],
      symbols_to_coins: {},
      loading: false,
      error: null,
      fetchCoins: async () => {
        console.log('fetchCoins started');
        // 如果已有缓存数据，不设置 loading 状态
        if (useCoinStore.getState().coins.length === 0) {
          set({ loading: true });
        }
        try {
          const response = await coinApi.list();
          console.log('fetchCoins raw response:', response);
          
          const coinsData = response.data.data || [];
          const coinsWithId = coinsData.map((coin: any) => ({
            id: coin._id.$oid,
            name: coin.name,
            spot_symbol: coin.spot_symbol,
            futures_symbol: coin.futures_symbol,
            spot_keywords: coin.spot_keywords,
            ignore_keywords: coin.ignore_keywords,
            is_blacklist: coin.is_blacklist,
            symbols: coin.symbols,
            futures_keywords: coin.futures_keywords,
            created_at: new Date(parseInt(coin.created_at.$date.$numberLong)).toISOString(),
            updated_at: new Date(parseInt(coin.updated_at.$date.$numberLong)).toISOString()
          }));
          const symbols_to_coins = coinsWithId.reduce((acc, coin) => {
            coin.symbols.forEach(symbol => {
              acc[symbol.symbol] = coin.name;
            })
            return acc;
          })
          set({ coins: coinsWithId, symbols_to_coins, error: null });
        } catch (error) {
          console.error('fetchCoins error:', error);
          set({ error: '获取币种列表失败' });
        } finally {
          set({ loading: false });
        }
      },
      createCoin: async (data) => {
        try {
          const response = await coinApi.create(data);
          set(state => ({
            coins: [...state.coins, response.data.data],
            error: null
          }));
        } catch (error) {
          console.error('createCoin error:', error);
          set({ error: '创建币种失败' });
          throw error;
        }
      },
      updateCoin: async (id, data) => {
        try {
          const response = await coinApi.update(id, data);
          set(state => ({
            coins: state.coins.map(coin => 
              coin.id === id ? response.data.data : coin
            ),
            error: null
          }));
        } catch (error) {
          console.error('updateCoin error:', error);
          set({ error: '更新币种失败' });
          throw error;
        }
      },
      deleteCoin: async (id) => {
        try {
          await coinApi.delete(id);
          set(state => ({
            coins: state.coins.filter(coin => coin.id !== id),
            error: null
          }));
        } catch (error) {
          console.error('deleteCoin error:', error);
          set({ error: '删除币种失败' });
          throw error;
        }
      },
      batchUpdateCoins: async (updates) => {
        try {
          await coinApi.batchUpdate(updates.map(([id, data]) => ({ id, data })));
          await useCoinStore.getState().fetchCoins();
          message.success('批量更新币种成功');
        } catch (error) {
          console.error('batchUpdateCoins error:', error);
          message.error('批量更新币种失败');
          throw error;
        }
      },
    }),
    {
      name: 'coins-storage',  // 存储的键名
      partialize: (state) => ({ coins: state.coins }),  // 只缓存 coins 数据
    }
  )
);