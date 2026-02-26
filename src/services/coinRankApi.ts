import { api } from "./authApi";
import axios from 'axios';

interface CoinQuote {
  name: string;
  price: number;
  marketCap: number;
  dominance: number;
}

interface CoinInfo {
  id: number;
  name: string;
  symbol: string;
  circulatingSupply: number;
  quotes: CoinQuote[];
}

interface CoinMarketCapResponse {
  data: {
    cryptoCurrencyList: CoinInfo[];
    totalCount: string;
  };
  status: {
    error_code: string;
    error_message: string;
  };
}

interface CacheData {
  timestamp: number;
  data: Map<string, string>;
}

// 新增 Bwequation API 的请求体接口
interface BwequationRankRequest {
  coins: string; // 逗号分隔的币种符号字符串，例如 "act,doge,btc"
}

// 新增 Bwequation API 的响应数据项接口
interface BwequationCoinRankInfo {
  symbol: string;
  name: string;
  total_volume: number;
  marketcap: number;
  fully_diluted_valuation?: number; // 根据截图，这个字段可能存在
  // 可以根据需要添加其他字段
}

// 新增 Bwequation API 的响应接口 (数组类型)
type BwequationRankResponse = BwequationCoinRankInfo[];

class CoinRankApi {
  private static CACHE_KEY = 'coinMarketCapCache';
  private static CACHE_DURATION = 4 * 60 * 60 * 1000; // 4小时的缓存时间
  private static cache: CacheData | null = null;

  private static async fetchMarketCaps(): Promise<Map<string, string>> {
    try {
      const response = await api.get<Record<string, string>>('/market_caps');
      return new Map(Object.entries(response.data));
    } catch (error) {
      console.error('获取市值数据失败:', error);
      throw error;
    }
  }

  private static loadFromCache(): boolean {
    const cached = localStorage.getItem(this.CACHE_KEY);
    if (cached) {
      const parsedCache = JSON.parse(cached);
      if (Date.now() - parsedCache.timestamp < this.CACHE_DURATION) {
        this.cache = {
          timestamp: parsedCache.timestamp,
          data: new Map(Object.entries(parsedCache.data))
        };
        return true;
      }
    }
    return false;
  }

  private static saveToCache(marketCaps: Map<string, string>) {
    const cacheData = {
      timestamp: Date.now(),
      data: Object.fromEntries(marketCaps)
    };
    localStorage.setItem(this.CACHE_KEY, JSON.stringify(cacheData));
    this.cache = {
      timestamp: cacheData.timestamp,
      data: marketCaps
    };
  }

  public static async getMarketCap(symbol: string): Promise<string | null> {
    try {
      // 检查缓存是否有效
      if (!this.cache && !this.loadFromCache()) {
        const marketCaps = await this.fetchMarketCaps();
        this.saveToCache(marketCaps);
      }

      return this.cache?.data.get(symbol) ?? null;
    } catch (error) {
      console.error('获取币种市值失败:', error);
      return null;
    }
  }

  public static async getAllMarketCaps(): Promise<Map<string, string>> {
    try {
      if (!this.cache && !this.loadFromCache()) {
        const marketCaps = await this.fetchMarketCaps();
        this.saveToCache(marketCaps);
      }

      return this.cache?.data ?? new Map();
    } catch (error) {
      console.error('获取所有市值数据失败:', error);
      return new Map();
    }
  }

  // 新增调用 Bwequation API 的函数
  public static async getBwequationMarketCapRank(coins: string): Promise<BwequationRankResponse | null> {
    try {
      const response = await axios.post<BwequationRankResponse>(
        'https://data-api.bwequation.com/api/coins-liquidity-marketcap-rank',
        { coins } // 请求体
      );
      return response.data;
    } catch (error) {
      console.error('获取 Bwequation 市值排名数据失败:', error);
      // 可以根据需要进行更详细的错误处理
      if (axios.isAxiosError(error)) {
        console.error('Axios error details:', error.response?.data);
      }
      return null;
    }
  }
}

export const coinRankApi = {
  /**
   * 获取指定币种的市值（格式化为 B/M 单位）
   * @param symbol 币种符号，如 "BTC"
   * @returns 格式化的市值字符串（如 "123.45B"），如果未找到则返回 null
   */
  getMarketCap: CoinRankApi.getMarketCap.bind(CoinRankApi),

  /**
   * 获取所有币种的市值数据（格式化为 B/M 单位）
   * @returns 币种市值的 Map 对象，key 为币种符号，value 为格式化的市值字符串
   */
  getAllMarketCaps: CoinRankApi.getAllMarketCaps.bind(CoinRankApi),

  /**
   * 获取指定币种列表的 Bwequation 市值排名数据
   * @param coins 逗号分隔的币种符号字符串，例如 "BTC,ETH,DOGE"
   * @returns 包含币种排名信息的数组，如果请求失败则返回 null
   */
  getBwequationMarketCapRank: CoinRankApi.getBwequationMarketCapRank.bind(CoinRankApi)
};