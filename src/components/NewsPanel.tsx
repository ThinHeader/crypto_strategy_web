import React, { useState, useEffect, useRef, useCallback } from 'react';
import './NewsPanel.css';
import { Card, List, Typography, Tag, Spin, message, Modal, Input, InputRef } from 'antd';
import { useNewsStore } from '../store/newsStore';
import { usePriceStore } from '../store/priceStore';
// ... 其他 imports ...
import { useCoinStore } from '../store/coinStore';
import SymbolPriceTag from './SymbolPriceTag';
import { motion, AnimatePresence } from 'framer-motion';
import { VerticalAlignBottomOutlined, VerticalAlignTopOutlined, SoundOutlined, SettingOutlined, FullscreenOutlined, FullscreenExitOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import VirtualList from 'rc-virtual-list';
import { newsApi } from '../services/newsApi';
import { eventBus } from '../services/eventBus';
import LocalSettings from './LocalSettings';
import OrderButtons from './OrderButtons';
import BybitOrderButtons from './BybitOrderButtons';
import { useNavigate } from 'react-router-dom';
import { useConfigStore } from '../store/configStore';
import { FuturesMatch } from '../types';

const globalHisNewsSet = new Set<string>();

// 添加尖锐刺耳的音效生成函数
let isPlayingSound = false; // Flag to track if the sound is currently playing
export const NewsPanel: React.FC = () => {
  // Construct the WebSocket URL using the current window location
  const BACKEND_WS_URL = `ws://${window.location.hostname}:${window.location.port}/ws`
  // const BACKEND_WS_URL = `ws://152.32.145.130:56777/ws`;
  // const BACKEND_WS_URL = `ws://localhost:3000/ws`;
  const { Text } = Typography;

  interface KeywordMatch {
    keyword: string;
    position: number;
    trade_direction: string;
    weight: number;
  }

  interface KeywordMatches {
    trade_direction: string;
    matches: {
      news: KeywordMatch[];
      long: KeywordMatch[];
      short: KeywordMatch[];
      ignore: KeywordMatch[];
    };
  }

  interface CoinMatch {
    keyword: string;
    position: number;
    coins: string[];
  }

  interface News {
    id: string;
    title: string;
    source: string;
    timestamp: string;
    keywords: string[];
    from: string;
    url?: string;
    keyword_matches?: KeywordMatches;
    coin_matches?: CoinMatch[];
    unique_coins: string[];
    future_prices?: Record<string, number>;
    bybit_future_prices?: Record<string, number>; // 修改为与实际使用一致的名称
    handle_time?: string;
    animationEndTime?: number;
    icon?: string;
    image?: string;
    quoted_user?: {
      text: string;
      image: string;
      name: string;
      screen_name: string;
      icon: string;
    };
    custom_label?: string;
    custom_color?: string;
  }

  const sourceConfig: Record<string, { color: string; label: string }> = {
    tree: { color: '#092b00', label: 'Tree' },
    tree_tokyo: { color: '#095900', label: 'TreeTokyo' },
    phoenix: { color: '#5c0011', label: 'Phoenix' },
    telegram: { color: '#002766', label: 'Telegram' },
    custom: { color: '#F0B90B', label: 'Custom' },
    trading: { color: '#a0a0a0', label: 'Trading' },
    default: { color: '#1f1f1f', label: 'Unknown' }
  };

  const translateText = async (text: string, newsId: string): Promise<string> => {
    const currentSoundEnabled = localStorage.getItem(SOUND_ENABLED_KEY) === 'true';
    const localSettings = localStorage.getItem('localSettings');
    const settings = localSettings ? JSON.parse(localSettings) : { autoTranslate: false };
    if (settings.translationService === 'google') {
      try {
        const data = await newsApi.translate(text);
        const translatedParts = data[0].map(item => item[0]);
        return translatedParts.join(' ');
      } catch (error) {
        console.error('Translation error:', error);
        message.error('翻译失败，请稍后重试');
        return text;
      }
    } else if (settings.translationService === 'grok') {
      try {
        const res = await newsApi.callGrokAI(text);
        // 判断翻译结果内是否有敏感词
        let sensitiveWords = settings.sensitiveWords;
        if (sensitiveWords && sensitiveWords.length > 0 && currentSoundEnabled) {
          let hasSensitiveWords = false;
          for (let word of sensitiveWords) {
            if (res && res.includes(word)) {
              hasSensitiveWords = true;
              break;
            }
          }
          if (hasSensitiveWords) {
            markNewsAsImportant(newsId, 10);
            playNotificationSound();
          }
        }
        return res ? res : text;
      } catch (error) {
        console.error('Translation error:', error);
        message.error('翻译失败，请稍后重试');
        return text;
      }
    } else {
      return text;
    }
  };

  // 修改 highlightKeywords 函数
  const highlightKeywords = (text: string, item: News) => {
    if (!item.keyword_matches?.matches) return text;

    // 清理文本，处理特殊字符
    const cleanText = text;

    // 创建一个包含所有关键词及其位置的映射
    const keywordMatches = new Map();

    Object.entries(item.keyword_matches.matches).forEach(([type, matches]) => {
      matches?.forEach(match => {
        let style = '';
        switch (type) {
          case 'long':
            style = 'background-color: rgba(82, 196, 26, 0.2); border-bottom: 1px solid #52c41a;';
            break;
          case 'short':
            style = 'background-color: rgba(245, 34, 45, 0.2); border-bottom: 1px solid #f5222d;';
            break;
          case 'ignore':
            style = 'background-color: rgba(102, 102, 102, 0.2); border-bottom: 1px solid #666666;';
            break;
        }
        // 存储关键词、位置和样式
        if (!keywordMatches.has(match.position)) {
          keywordMatches.set(match.position, {
            keyword: match.keyword,
            style: style
          });
        }
      });
    });

    // 按位置升序排序
    const positions = Array.from(keywordMatches.keys()).sort((a, b) => a - b);

    // 从前向后替换
    let result = cleanText;
    let offset = 0;  // 用于跟踪HTML标签导致的位置偏移

    positions.forEach(position => {
      const { keyword, style } = keywordMatches.get(position);
      const actualPosition = position + offset;
      const before = result.slice(0, actualPosition);
      const match = result.slice(actualPosition, actualPosition + keyword.length);
      const after = result.slice(actualPosition + keyword.length);

      if (match === keyword) {  // 确保完全匹配
        const spanTag = `<span style="${style}">${match}</span>`;
        result = `${before}${spanTag}${after}`;
        // 更新偏移量
        offset += spanTag.length - keyword.length;
      }
    });

    return <span dangerouslySetInnerHTML={{ __html: result }} />;
  };

  const RECONNECT_DELAY = 1000; // 3 seconds delay between reconnection attempts
  const PING_INTERVAL = 30000; // 30 seconds

  // Add these new constants for keyword tag colors
  const keywordColors = {
    news: '#8B4513',    // Dark brown for news keywords
    long: '#52c41a',    // Green for long trading
    short: '#f5222d',   // Red for short trading
    ignore: '#666666'   // Grey for ignored keywords
  };

  // 添加状态指示器的样式
  const StatusDot = ({ active }: { active: boolean }) => (
    <span
      style={{
        display: 'inline-block',
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        backgroundColor: active ? '#52c41a' : '#f5222d',
        marginRight: '8px',
        transition: 'background-color 0.3s'
      }}
    />
  );

  const playNotificationSound = () => {
    // If the sound is already playing, return immediately
    if (isPlayingSound) {
      console.log('Sound is already playing, skipping.');
      return;
    }

    try {
      isPlayingSound = true; // Set the flag to true
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // Set initial volume to 0
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);

      const duration = 3;     // Total duration
      const interval = 0.5;   // Interval for tone changes
      const startTime = audioContext.currentTime;

      // Create the rhythmic pattern
      for (let time = 0; time < duration; time += interval) {
        // Main tone (low frequency)
        oscillator.frequency.setValueAtTime(150, startTime + time);
        gainNode.gain.setValueAtTime(0.9, startTime + time); // Increased volume
        gainNode.gain.exponentialRampToValueAtTime(0.1, startTime + time + interval * 0.3);

        // Secondary tone (mid frequency)
        oscillator.frequency.setValueAtTime(450, startTime + time + interval * 0.3);
        gainNode.gain.setValueAtTime(0.4, startTime + time + interval * 0.3);
        gainNode.gain.exponentialRampToValueAtTime(0.1, startTime + time + interval * 0.6);

        // High tone (accent)
        oscillator.frequency.setValueAtTime(900, startTime + time + interval * 0.6);
        gainNode.gain.setValueAtTime(0.2, startTime + time + interval * 0.6);
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + time + interval);
      }

      // Use square wave for more piercing sound
      oscillator.type = 'square';

      // Add fade-in and fade-out
      gainNode.gain.setValueAtTime(0, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.8, startTime + 0.1);
      gainNode.gain.setValueAtTime(0.8, startTime + duration - 0.2);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      // Set the onended event handler to reset the flag
      oscillator.onended = () => {
        isPlayingSound = false;
        // Clean up the audio context to release resources
        audioContext.close().catch(e => console.error("Error closing AudioContext:", e));
        console.log('Sound finished playing.');
      };

      oscillator.start(startTime);
      oscillator.stop(startTime + duration);

    } catch (error) {
      console.error('播放提示音失败:', error);
      isPlayingSound = false; // Reset the flag in case of an error
    }
  };
  // 1. 首先在组件顶部定义一个常量
  const SOUND_ENABLED_KEY = 'newsSound';  // 使用常量避免拼写错误

  // 添加触摸滑动速度控制常量
  const TOUCH_SENSITIVITY = 0.2; // 控制触摸滑动的灵敏度，值越小滑动越慢

  const { news, loading } = useNewsStore();
  const { config, getConfig } = useConfigStore();
  useEffect(() => {
    getConfig();
    console.log('Fetching config...');
  }, [getConfig]);
  const { coins, fetchCoins } = useCoinStore();
  const [visibleItems, setVisibleItems] = useState<number>(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [translatedTitles, setTranslatedTitles] = useState<Record<string, string>>({});
  const [tranlatedTexts, setTranslatedTexts] = useState<Record<string, string>>({});

  const [showScrollButton, setShowScrollButton] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const pingIntervalRef = useRef<NodeJS.Timeout>();
  const MAX_NEWS_ITEMS = 200;
  const CONTAINER_HEIGHT = window.innerHeight - 90; // 减去头部高度
  const ITEM_HEIGHT = 150; // 预估每个项目的高度
  const [autoScroll, setAutoScroll] = useState(false);
  const virtualListRef = useRef<any>(null); // 用于引用 VirtualList
  const [latestNewsId, setLatestNewsId] = useState<string | null>(null);
  const [animationClasses, setAnimationClasses] = useState<Map<string, string>>(new Map());
  const animationCounter = useRef(0);
  const [animationTimers, setAnimationTimers] = useState<Map<string, number>>(new Map());
  const timerRef = useRef<NodeJS.Timeout>();
  const [latencies, setLatencies] = useState<Record<string, number>>({});
  const [lastUpdateTime, setLastUpdateTime] = useState<Record<string, number>>({
    tree: Date.now(),
    tree_tokyo: Date.now(),
    phoenix: Date.now(),
    telegram: Date.now()
  });
  const [selectedSymbols, setSelectedSymbols] = useState<FuturesMatch[] | null>(null);
  const [quickSearch, setQuickSearch] = useState('');
  const [isOrderModalVisible, setIsOrderModalVisible] = useState((false));
  // 添加 ref
  const searchInputRef = useRef<InputRef>(null);

  // 添加 effect 来处理模态框打开时的自动聚焦
  useEffect(() => {
    if (isOrderModalVisible) {
      // 短暂延迟以确保模态框完全打开
      setTimeout(() => {
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }, 100);
    }
  }, [isOrderModalVisible]);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    // 确保在组件加载时就设置初始值
    const saved = localStorage.getItem(SOUND_ENABLED_KEY);
    if (saved === null) {  // 如果是第一次访问，saved 会是 null
      localStorage.setItem(SOUND_ENABLED_KEY, 'true');  // 设置默认值
      return true;
    }
    return JSON.parse(saved);
  });
  const [isSettingsModalVisible, setIsSettingsModalVisible] = useState(false);
  const navigate = useNavigate();

  // 修改触摸相关的状态和常量
  const [touchStartY, setTouchStartY] = useState<number>(0);
  const [scrollStartPosition, setScrollStartPosition] = useState<number>(0);
  const [isTouching, setIsTouching] = useState(false);
  const [lastTouchY, setLastTouchY] = useState<number>(0);
  const [scrollVelocity, setScrollVelocity] = useState<number>(0);
  // 删除原有的 prices state
  const prices = usePriceStore((state) => state.prices);
  const updatePrices = usePriceStore((state) => state.updatePrices);

  // 3. 修改 toggleSound 函数
  const toggleSound = useCallback(() => {
    setSoundEnabled(prev => {
      const newValue = !prev;
      localStorage.setItem(SOUND_ENABLED_KEY, JSON.stringify(newValue));
      // console.log('Sound enabled:', newValue);  // 添加日志以便调试
      return newValue;
    });
  }, []);

  const fetchInitialNews = async () => {
    try {
      // Mock data
      const mockNews = {
        id: "mock-1",
        title: "Mock News Title",
        source: "telegram",
        timestamp: new Date().toISOString(),
        keywords: ["test", "mock"],
        from: "Mock Source",
        url: "https://example.com",
        keyword_matches: {
          trade_direction: "long",
          matches: {
            news: [{ keyword: "news", position: 0, trade_direction: "news", weight: 1 }],
            long: [{ keyword: "long", position: 5, trade_direction: "long", weight: 1 }],
            short: [{ keyword: "short", position: 3, trade_direction: "long", weight: 1 }],
            ignore: [{ keyword: "ignore", position: 5, trade_direction: "long", weight: 1 }]
          }
        },
        coin_matches: [{ keyword: "mock", position: 5, coins: ["BTCUSDT", "ETHUSDT"] }],
        handle_time: "2ms"
      };

      setTimeout(() => {
        useNewsStore.getState().appendNews(mockNews);
      }, 1000); // Delay of 1000 milliseconds (1 second)
    } catch (error) {
      console.error('Failed to load mock news:', error);
      message.error('Failed to load news');
    }
  };
  // 添加新的状态来存储重要新闻的ID
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      .important-news {
        border: 2px solid #f5222d !important;
        transition: border-color 0.3s ease;
      }
    `;
    document.head.appendChild(style);
    // return () => {
    //   style.remove();
    // };
  }, []);
  const [importantNewsIds, setImportantNewsIds] = useState<Set<string>>(new Set());
  // 添加标记重要新闻的函数
  const markNewsAsImportant = (newsId: string, mils: number) => {
    // 将新闻 ID 添加到重要新闻集合中
    setImportantNewsIds(prev => new Set(prev).add(newsId));

    // 更新样式
    setTimeout(() => {
      const element = document.querySelector(`[data-news-id="${newsId}"]`);
      if (element) {
        element.classList.add('important-news');
      } else {
        console.warn(`未找到ID为 ${newsId} 的新闻元素`);
      }
    }, mils);
    // 5秒后移除样式
    setTimeout(() => {
      setImportantNewsIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(newsId);
        return newSet;
      });
      const element = document.querySelector(`[data-news-id="${newsId}"]`);
      if (element) {
        element.classList.remove('important-news');
      } else {
        console.warn(`未找到ID为 ${newsId} 的新闻元素`);
      }
    }, 120000);
  };
  // 添加新的函数来处理动画样式
  const handleNewsAnimation = (newsItem: News, animationClass: string) => {
    // console.log('Handling animation for news item:', newsItem.id, "with class:", animationClass);
    const isImportant = (newsItem.keyword_matches?.matches?.news ? newsItem.keyword_matches.matches.news.length > 0 : false);
    if (isImportant) {
      markNewsAsImportant(newsItem.id, 500);
    }
    // 更新动画类
    setAnimationClasses(prev => {
      const newMap = new Map(prev);
      newMap.set(newsItem.id, animationClass);
      return newMap;
    });

    // 创建动画样式
    const style = document.createElement('style');
    style.setAttribute('data-animation', animationClass);

    style.textContent = `
      @keyframes ${animationClass} {
        0%, 100% { box-shadow: inset 0 0 0 0 rgba(24, 144, 255, 0); }
        50% { box-shadow: inset 0 0 0 8px rgba(24, 144, 255, 0.8); }
      }
      .${animationClass} {
        animation: ${animationClass} 3s ease-out infinite;
      }
    `;

    document.head.appendChild(style);

    // 更新动画计时器
    setAnimationTimers(prev => {
      const newTimers = new Map(prev);
      newTimers.set(newsItem.id, 1);
      return newTimers;
    });

    // 处理计时器逻辑
    if (!timerRef.current) {
      timerRef.current = setInterval(() => {
        setAnimationTimers(prev => {
          const newTimers = new Map(prev);
          let hasActiveTimers = false;

          for (const [id, time] of prev.entries()) {
            if (time >= 60) {
              newTimers.delete(id);
              // 移除动画类
              setAnimationClasses(classes => {
                const newClasses = new Map(classes);
                newClasses.delete(id);
                return newClasses;
              });
              // 清理动画样式
              const styleElement = document.querySelector(`style[data-animation="${animationClass}"]`);
              if (styleElement) {
                styleElement.remove();
              }
            } else {
              hasActiveTimers = true;
              newTimers.set(id, time + 1);
            }
          }

          // 如果没有活动的计时器，清除interval
          if (!hasActiveTimers && timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = undefined;
          }

          return newTimers;
        });
      }, 1000);
    }
  };
  // 修改 handlePriceUpdate
  const handlePriceUpdate = useCallback((data: any) => {
    if (!data?.spot_prices || !data?.futures_prices) {
      console.warn('Invalid price update data:', data);
      return;
    }
    updatePrices(data);
  }, [updatePrices]);
  const connectWebSocket = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    const ws = new WebSocket(BACKEND_WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      // Set up ping interval when connection opens
      pingIntervalRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send('ping');
        }
      }, PING_INTERVAL);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.Latency) {
        // 更新对应数据源的延迟显示和最后更新时间
        setLatencies(prev => ({
          ...prev,
          [data.Latency.source]: data.Latency.latency
        }));
        setLastUpdateTime(prev => ({
          ...prev,
          [data.Latency.source]: Date.now()
        }));
      } else if (data.NewsUpdate) {
        let itemId = data.NewsUpdate.url ? data.NewsUpdate.url.replace(/\/$/, '').replace('twitter.com', 'x.com') : data.NewsUpdate.id
        // console.log('Futures prices:', futures_prices);
        if (globalHisNewsSet.has(data.NewsUpdate.title) || globalHisNewsSet.has(itemId)) { // 文本重复或者id重复
          console.log('Duplicate news item:', data.NewsUpdate.title, itemId);
          return;
        } else {
          // 直接添加到全局 Set
          globalHisNewsSet.add(data.NewsUpdate.title);
          globalHisNewsSet.add(itemId);

          // 限制 Set 大小，防止内存泄漏
          if (globalHisNewsSet.size > 1000) {
            const iterator = globalHisNewsSet.values();
            for (let i = 0; i < 200; i++) {
              globalHisNewsSet.delete(iterator.next().value);
            }
          }
        }
        // 新增音效判断逻辑
        // 修改自动翻译逻辑
        const localSettings = localStorage.getItem('localSettings');
        const settings = localSettings ? JSON.parse(localSettings) : { autoTranslate: false };
        const hasNewsKeywords = data.NewsUpdate.keyword_matches?.matches?.news?.length > 0;
        const hasCoinMatches = data.NewsUpdate.coin_matches?.length > 0;
        const currentSoundEnabled = localStorage.getItem(SOUND_ENABLED_KEY) === 'true';
        const isDarkModeOn = settings?.darkMode === true;
        const coinBlackList = settings?.coinBlacklist || [];
        data.NewsUpdate.coin_matches?.forEach(match => {
          match.coins.forEach(coin => {
            if (coinBlackList.includes(coin)) {
              match.coins = match.coins.filter(c => c !== coin);
            }
          })
        })
        if (currentSoundEnabled && hasNewsKeywords) {
          if (!isDarkModeOn) {
            playNotificationSound();
          } else {
            if (hasCoinMatches) {
              playNotificationSound();
            }
          }
        }
        console.log('Received news update:', data);
        const uniqueCoins = Array.from(new Set(
          (data.NewsUpdate.coin_matches || []).flatMap(match => match.coins)
            .map(coin => {
                const futuresSymbol = getFuturesSymbol(coin);
                return futuresSymbol;
            })
            .filter(Boolean) // 过滤掉 null 值
        )) as string[];
        let prices = usePriceStore.getState().prices;
        // console.log('Unique coins:', uniqueCoins);
        let futures_prices = uniqueCoins.reduce<Record<string, number>>((acc, coin) => {
          if (prices.futures[coin]) {
            acc[coin] = prices.futures[coin];
          } else {
            console.error('Coin not found in prices:', coin);
            acc[coin] = 0;
          }
          return acc;
        }, {});
        
        // 添加 bybit_futures_prices
        let bybit_futures_prices = uniqueCoins.reduce<Record<string, number>>((acc, coin) => {
          if (prices.bybit_futures[coin]) {
            acc[coin] = prices.bybit_futures[coin];
          } else {
            // 不记录错误，因为不是所有币种都有 bybit 期货
            acc[coin] = 0;
          }
          return acc;
        }, {});
        
        const newsItem = {
          id: itemId,
          title: data.NewsUpdate.title,
          source: data.NewsUpdate.msg_type,
          timestamp: data.NewsUpdate.timestamp,
          keywords: data.NewsUpdate.keywords,
          icon: data.NewsUpdate.icon,
          image: data.NewsUpdate.image, // 添加 image 属性，类型为 string
          url: data.NewsUpdate.url,
          from: data.NewsUpdate.source,
          keyword_matches: data.NewsUpdate.keyword_matches,
          coin_matches: data.NewsUpdate.coin_matches as CoinMatch[],
          handle_time: data.NewsUpdate.handle_time,
          animationEndTime: Date.now() + 60000,
          unique_coins: uniqueCoins,
          future_prices: futures_prices,
          bybit_future_prices: bybit_futures_prices, // 添加 bybit 期货价格
          quoted_user: data.NewsUpdate.quoted_user,
          custom_label: data.NewsUpdate.custom_label,
          custom_color: data.NewsUpdate.custom_color,
        };

        // 更新对应数据源的最后更新时间
        setLastUpdateTime(prev => ({
          ...prev,
          [data.NewsUpdate.msg_type]: Date.now()
        }));

        // 直接添加新闻，让 store 处理清理逻辑
        useNewsStore.getState().appendNews(newsItem);

        // 生成动画类名并处理动画
        const animationClass = `highlight-pulse-${animationCounter.current++}`;
        handleNewsAnimation(newsItem, animationClass);

        if (settings.autoTranslate && !translatedTitles[newsItem.id]) {
          if (tranlatedTexts[newsItem.title] && tranlatedTexts[newsItem.title] !== "翻译中...") {
            setTranslatedTitles(prev => ({
              ...prev,
              [newsItem.id]: tranlatedTexts[newsItem.title]
            }));
            return;
          }
          setTranslatedTexts(prev => ({
            ...prev,
            [newsItem.title]: "翻译中..."
          }))
          setTranslatedTitles(prev => ({
            ...prev,
            [newsItem.id]: "翻译中..."
          }));
          translateText(newsItem.quoted_user ? newsItem.title + " >>QUOTE:  " + newsItem.quoted_user.text : newsItem.title, newsItem.id)
            .then(translatedTitle => {
              setTranslatedTitles(prev => ({
                ...prev,
                [newsItem.id]: translatedTitle
              }));
              setTranslatedTexts(prev => ({
                ...prev,
                [newsItem.title]: translatedTitle
              }));
            })
            .catch(error => {
              console.error('自动翻译失败:', error);
            });
        }
      } else if (data.AccountUpdate) {
        // message.info('收到账户更新');
        eventBus.emit('accountUpdate', data.AccountUpdate);
      } else if (data.PriceUpdate) {
        eventBus.emit('priceUpdate', data.PriceUpdate);
        handlePriceUpdate(data.PriceUpdate);
      } else if (data.Alert) {
        if (data.Alert.level === 'error') {
          message.error(data.Alert.message);
        } else if (data.Alert.level === 'info') {
          message.info(data.Alert.message);
        }
      }
    };

    ws.onclose = () => {
      console.log('WebSocket connection closed. Attempting to reconnect...');
      // Clear ping interval when connection closes
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
      }
      reconnectTimeoutRef.current = setTimeout(connectWebSocket, RECONNECT_DELAY);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      ws.close(); // This will trigger onclose and attempt reconnection
    };
  }, []);

  useEffect(() => {
    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      // Clean up ping interval on component unmount
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
      }
    };
  }, [connectWebSocket]);

  useEffect(() => {
    fetchInitialNews();
  }, []);

  useEffect(() => {
    if (loading) {
      setVisibleItems(0);
      return;
    }

    const timer = setInterval(() => {
      setVisibleItems(prev => {
        if (prev >= news.length) {
          clearInterval(timer);
          setTimeout(() => {
            if (scrollContainerRef.current) {
              scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
            }
          }, 100);
          return prev;
        }
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
        }
        return prev + 1;
      });
    }, 200);

    return () => clearInterval(timer);
  }, [loading]);

  const displayNews = news as News[];

  const handleNewsClick = async (item: News) => {
    // 如果已经翻译过，则不重复翻译
    if (translatedTitles[item.id]) {
      return;
    }
    setTranslatedTitles(prev => ({
      ...prev,
      [item.id]: "翻译中..."
    }));
    const translatedTitle = await translateText(item.title, item.id);
    setTranslatedTitles(prev => ({
      ...prev,
      [item.id]: translatedTitle
    }));
  };

  const scrollToBottom = () => {
    if (virtualListRef.current) {
      virtualListRef.current.scrollTo({
        index: displayNews.length - 1, // 滚动到最后一项
        align: 'end', // 确保最后一项在视图底部
        behavior: 'smooth'
      });
    }
  };

  const scrollToTop = () => {
    if (virtualListRef.current) {
      virtualListRef.current.scrollTo({
        index: 0, // 滚动到第一项
        align: 'start', // 确保第一项在视图顶部
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    const container = scrollContainerRef.current;
    const handleScroll = () => {
      if (container) {
        const { scrollTop, scrollHeight, clientHeight } = container;
        const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
        setShowScrollButton(!isNearBottom);
      }
    };

    container?.addEventListener('scroll', handleScroll);
    return () => container?.removeEventListener('scroll', handleScroll);
  }, []);

  // 监听新闻更新，自动滚动到底部
  useEffect(() => {
    if (autoScroll) {
      scrollToBottom();
    }
  }, [news, autoScroll]);

  // 清定时器
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // 修改 LatencyDisplay 组件
  const LatencyDisplay = () => {
    const defaultSources = ['tree', 'tree_tokyo', 'phoenix', 'telegram'];

    return (
      <div style={{
        display: 'flex',
        gap: '4px',
        justifyContent: 'center',
        padding: '4px 8px',
        background: 'rgba(0, 0, 0, 0.75)',
        borderRadius: '8px',
        margin: '0 auto 12px',
        width: '100%',
        whiteSpace: 'nowrap', // 防止换行
        overflowX: 'auto',    // 内容溢出时显示滚动条
      }}>
        {defaultSources.map((source) => (
          <div key={source} style={{
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            color: '#fff',
            fontSize: '11px',
            padding: '2px',
            minWidth: 'fit-content',
          }}>
            <StatusDot active={Date.now() - (lastUpdateTime[source] || 0) <= 30000} />
            <Tag
              color={sourceConfig[source]?.color || sourceConfig.default.color}
              style={{
                margin: 0,
                padding: '0 2px',
                fontSize: '11px',
                lineHeight: '16px',
              }}
            >
              {sourceConfig[source]?.label || source}
            </Tag>
            <span style={{
              minWidth: '32px',
              textAlign: 'right'
            }}>
              {latencies[source] !== undefined ? `${latencies[source]}ms` : '-'}
            </span>
          </div>
        ))}
      </div>
    );
  };

  // 添加事件监听器
  useEffect(() => {
    const handleCustomNews = (newsData: any) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(newsData));
        console.log('已发送自定义新闻:', newsData);
      } else {
        message.error('WebSocket 连接未建立，无法发送新闻');
      }
    };

    // 订阅 customNews 事件
    eventBus.on('customNews', handleCustomNews);

    // 清理函数
    return () => {
      eventBus.off('customNews', handleCustomNews);
    };
  }, []); // 空依赖数组，只在组件挂载时运行一次

  // 添加一个辅助函数来获取币种的期货交易对
  const getFuturesSymbol = useCallback((coinName: string) => {
    const coin = coins.find(c =>
      c.spot_symbol === coinName
    );

    if (!coin) return null;
    // console.log("coin: match", coin);
    const futuresSymbol = coin.symbols?.find(s =>
      s.exchange === 'binance-futures' || s.exchange === 'bybit-perps'

    )?.symbol;

    return futuresSymbol || null;
  }, [coins]);
  
  // 添加一个辅助函数来获取币种的期货匹配信息
  const getFuturesMatch = useCallback((coinName: string): FuturesMatch | null => {
    const coin = coins.find(c =>
      c.spot_symbol === coinName
    );

    if (!coin) return null;
    
    const binanceFutures = coin.symbols?.find(s =>
      s.exchange === 'binance-futures'
    )?.symbol;
    
    const bybitPerps = coin.symbols?.find(s =>
      s.exchange === 'bybit-perps'
    )?.symbol;
    
    if (!binanceFutures && !bybitPerps) return null;
    
    return {
      symbol: coin.spot_symbol,
      binance_futures: binanceFutures || undefined,
      bybit_perps: bybitPerps || undefined
    };
  }, [coins]);
  // 根据输入模糊匹配币种期货交易对
  const handleCoinInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = event.target.value.toLowerCase();
    const matchingCoins = coins.filter(coin =>
      coin.spot_symbol.toLowerCase().includes(inputValue) && coin.symbols?.some(symbol =>
        symbol.exchange === 'binance-futures' || symbol.exchange === 'bybit-perps'
      )
    );
    
    // 返回匹配的期货交易对信息，包含 binance_futures 和 bybit_perps
    const matchingFutures = matchingCoins
      .map(coin => getFuturesMatch(coin.spot_symbol))
      .filter(Boolean) as FuturesMatch[];

    // 按币种名称长度排序
    return matchingFutures.sort((a, b) => (a.symbol?.length || 0) - (b.symbol?.length || 0));
  }
  // 修改渲染关联币种的部分
  const renderCoinMatches = (item: News) => {
    if (!item.coin_matches || item.coin_matches.length === 0) return null;

    // 收集所有匹配到的币种，并获取其对应的期货匹配信息，然后去重
    const futuresMatches = Array.from(new Map(
      item.coin_matches.flatMap(match => match.coins)
        .map(coin => getFuturesMatch(coin))
        .filter(Boolean)
        .map(match => [match?.symbol, match])
    ).values()) as FuturesMatch[]; // 使用Map根据symbol去重

    if (futuresMatches.length === 0) return null;

    return (
      <div style={{ marginBottom: '4px', marginLeft: '16px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {futuresMatches.map((match, index) => (
            <div
              key={`coin-${index}`}
              style={{
                display: 'grid',
                gridTemplateColumns: '120px auto',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {match.binance_futures && (
                <>
                  <div style={{ justifySelf: 'end' }}>
                    <SymbolPriceTag
                      exchange="binance"
                      symbol={match.binance_futures}
                      onClick={() => handleSymbolClick('binance', match.binance_futures || '')}
                      initialPrice={item.future_prices?.[match.binance_futures] || 0}
                      currentPrice={prices?.[match.binance_futures] || 0}
                    />
                  </div>
                  <OrderButtons symbol={match.binance_futures} leverage={config?.futures_leverage || 5} />
                </>
              )}
              
              {(match.bybit_perps&&!match.binance_futures) && (
                <>
                  <div style={{ justifySelf: 'end', marginTop: match.binance_futures ? '8px' : '0' }}>
                    <SymbolPriceTag
                      exchange="bybit"
                      symbol={match.bybit_perps}
                      onClick={() => handleSymbolClick('bybit', match.bybit_perps || '')}
                      initialPrice={item.bybit_future_prices?.[match.bybit_perps] || 0}
                      currentPrice={prices?.[match.bybit_perps] || 0}
                    />
                  </div>
                  <BybitOrderButtons symbol={match.bybit_perps} leverage={config?.futures_leverage || 5} />
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  // 添加初始化 coins 的 useEffect
  useEffect(() => {
    console.log('NewsPanel mounted, calling fetchCoins');
    fetchCoins();
  }, [fetchCoins]);

  const handleSymbolClick = (exchange: string, symbol: string) => {
    if (exchange === 'binance') {
      navigate(`/market?symbol=${symbol}&interval=1m&type=binance_futures`);
    } else if (exchange === 'bybit') {
      navigate(`/market?symbol=${symbol}&interval=1m&type=bybit_futures`);
    } else {
      navigate(`/market?symbol=${symbol}&interval=1m`);
    }
  };

  // 添加全屏状态
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 添加全屏切换函数
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
        .then(() => {
          setIsFullscreen(true);
        })
        .catch(err => {
          message.error('无法进入全屏模式');
        });
    } else {
      document.exitFullscreen()
        .then(() => {
          setIsFullscreen(false);
        })
        .catch(err => {
          message.error('无法退出全屏模式');
        });
    }
  };

  // 监听全屏变化
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  return (
    <div style={{
      height: 'calc(100vh)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      position: 'relative',
    }}>
      <div style={{
        margin: '16px 0 0',
        textAlign: 'center',
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '8px'
        }}>
          <Button
            type="text"
            size="small"
            onClick={toggleSound}
            icon={<SoundOutlined />}
            style={{
              color: soundEnabled ? '#1890ff' : '#595959',
              backgroundColor: soundEnabled ? 'rgba(24, 144, 255, 0.1)' : 'transparent',
              border: soundEnabled ? '1px solid #1890ff' : '1px solid transparent',
            }}
          />
          <Button
            type="text"
            size="small"
            onClick={scrollToTop}
            style={{
              color: '#1890ff',
              fontSize: '12px',
            }}
            icon={<VerticalAlignTopOutlined />}
          />
          <Button
            type="text"
            size="small"
            style={{
              margin: 0,
              fontSize: '18px',
              color: '#D4AF37',
              border: isOrderModalVisible ? '1px solid #D4AF37' : '1px solid transparent',
              backgroundColor: isOrderModalVisible ? 'rgba(212, 175, 55, 0.1)' : 'transparent',
              padding: '0 12px'
            }}
            onClick={() => {
              setIsOrderModalVisible(true);
              setSelectedSymbols(null);
              setQuickSearch('');
            }}
          >
            实时新闻
          </Button>
          <Button
            type="text"
            size="small"
            onClick={scrollToBottom}
            style={{
              color: '#1890ff',
              fontSize: '12px',
            }}
            icon={<VerticalAlignBottomOutlined />}
          />
          <Button
            type="text"
            size="small"
            onClick={() => setIsSettingsModalVisible(true)}
            icon={<SettingOutlined />}
            style={{
              color: '#1890ff',
              fontSize: '12px',
            }}
          />
          <Button
            type="text"
            size="small"
            onClick={toggleFullscreen}
            icon={isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
            style={{
              color: '#1890ff',
              fontSize: '12px',
            }}
          />
        </div>
        <LatencyDisplay />
      </div>
      <div
        ref={scrollContainerRef}
        style={{
          flex: 1,
          position: 'relative',
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          touchAction: 'pan-y', // 修改这里，允许垂直平移
          userSelect: 'none'
        }}
      >
        {loading ? (
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <Spin />
          </div>
        ) : (
          <VirtualList
            ref={virtualListRef}
            data={displayNews}
            height={CONTAINER_HEIGHT}
            itemHeight={ITEM_HEIGHT}
            itemKey="id"
          >
            {(item: News) => (
              <List.Item
                className={`${animationClasses.get(item.id)} ${importantNewsIds.has(item.id) ? 'important-news' : ''} `}
                data-news-id={item.id}
                style={{
                  padding: '12px 16px',
                  borderBottom: '0.5px dashed #a1a1a1',
                  position: 'relative',
                }}
              >
                {animationTimers.get(item.id) !== undefined && (
                  <div style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    background: 'rgba(24, 144, 255, 0.2)',
                    padding: '2px 6px',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#1890ff'
                  }}>
                    {animationTimers.get(item.id)}s
                  </div>
                )}
                <div style={{ width: '100%' }}>
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}>
                      <div>
                        <div style={{
                          display: 'inline',
                          color: '#bfbfbf',
                          cursor: 'pointer',
                          fontSize: '15px'
                        }}
                          onClick={() => handleNewsClick(item)}
                        >
                          <Tag
                            color={item.custom_color || sourceConfig[item.source]?.color || sourceConfig.default.color}
                            style={{
                              fontSize: '14px',
                              padding: '0 6px',
                              marginRight: '4px',
                              display: 'inline-block',
                              verticalAlign: 'middle'
                            }}
                          >
                            {item.custom_label || sourceConfig[item.source]?.label || sourceConfig.default.label}
                          </Tag>
                          {highlightKeywords(item.title, item)}
                        </div>
                        {item.image && (
                          <div style={{
                            marginTop: '8px',
                            width: '100%',
                            height: '300px', // 固定高度
                            borderRadius: '8px',
                            overflow: 'hidden',
                            display: 'flex', // Add flex display
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            {item.image?.toLowerCase().endsWith('.mp4') ? (
                              <video
                                src={item.image}
                                style={{
                                  maxWidth: '100%',
                                  maxHeight: '100%',
                                  cursor: 'pointer',
                                  objectFit: 'contain'
                                }}
                                controls
                                onClick={() => {
                                  Modal.info({
                                    icon: null,
                                    maskClosable: true,
                                    content: (
                                      <div style={{
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        margin: '-24px',
                                        height: '90vh'
                                      }}>
                                        <video
                                          src={item.image}
                                          style={{
                                            width: 'auto',
                                            height: '100%',
                                            maxWidth: '100%',
                                            objectFit: 'contain'
                                          }}
                                          controls
                                          autoPlay
                                        />
                                      </div>
                                    ),
                                    width: 'max-content',
                                    footer: null
                                  });
                                }}
                              />
                            ) : (
                              <img
                                src={item.image}
                                style={{
                                  maxWidth: '100%',
                                  maxHeight: '100%',
                                  height: 'auto',
                                  cursor: 'pointer',
                                  objectFit: 'contain'
                                }}
                                alt="News image"
                                onClick={() => {
                                  Modal.info({
                                    icon: null,
                                    maskClosable: true,
                                    content: (
                                      <div style={{
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        margin: '-24px',
                                        height: '90vh'
                                      }}>
                                        <img
                                          src={item.image}
                                          style={{
                                            width: 'auto',
                                            height: '100%',
                                            maxWidth: '100%',
                                            objectFit: 'contain'
                                          }}
                                          alt="News image fullscreen"
                                        />
                                      </div>
                                    ),
                                    width: 'max-content',
                                    footer: null
                                  });
                                }}
                              />
                            )}
                          </div>
                        )}
                        {/* 引用用户 */}
                        {item.quoted_user && (
                          <div style={{
                            color: '#fff',
                            fontSize: '14px',
                            padding: '12px',
                            backgroundColor: 'rgba(255, 255, 255, 0.04)',
                            borderRadius: '8px',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
                              {item.quoted_user.icon && (
                                <img
                                  src={item.quoted_user.icon}
                                  alt={item.quoted_user.name}
                                  style={{
                                    width: '24px',
                                    height: '24px',
                                    borderRadius: '50%',
                                    marginRight: '8px'
                                  }}
                                />
                              )}
                              <div>
                                <div style={{ fontWeight: 'bold' }}>{item.quoted_user.name}</div>
                                <div style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '12px' }}>@{item.quoted_user.screen_name}</div>
                              </div>
                            </div>
                            <div style={{ whiteSpace: 'pre-wrap' }}>{item.quoted_user.text}</div>
                            {item.quoted_user.image && (
                              <div style={{ maxHeight: '300px', overflow: 'hidden', borderRadius: '4px', marginTop: '8px' }}>
                                {item.quoted_user.image.endsWith('.mp4') ? (
                                  <video
                                    src={item.quoted_user.image}
                                    controls
                                    autoPlay
                                    loop
                                    muted
                                    style={{
                                      maxWidth: '100%',
                                      maxHeight: '300px',
                                      width: 'auto',
                                      height: 'auto',
                                      objectFit: 'contain',
                                      cursor: 'pointer',
                                      margin: '0 auto',
                                      display: 'block'
                                    }}
                                    onClick={() => {
                                      Modal.info({
                                        icon: null,
                                        maskClosable: true,
                                        content: (
                                          <div style={{
                                            display: 'flex',
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            margin: '-24px',
                                            height: '90vh'
                                          }}>
                                            <video
                                              src={item.quoted_user?.image}
                                              style={{
                                                maxWidth: '100%',
                                                maxHeight: '100%',
                                                width: 'auto',
                                                height: 'auto',
                                                objectFit: 'contain'
                                              }}
                                              controls
                                              autoPlay
                                            />
                                          </div>
                                        ),
                                        width: 'max-content',
                                        footer: null
                                      });
                                    }}
                                  />
                                ) : (
                                  <img
                                    src={item.quoted_user.image}
                                    alt="Quoted tweet image"
                                    style={{
                                      maxWidth: '100%',
                                      maxHeight: '300px',
                                      width: 'auto',
                                      height: 'auto',
                                      objectFit: 'contain',
                                      cursor: 'pointer',
                                      margin: '0 auto',
                                      display: 'block'
                                    }}
                                    onClick={() => {
                                      Modal.info({
                                        icon: null,
                                        maskClosable: true,
                                        content: (
                                          <div style={{
                                            display: 'flex',
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            margin: '-24px',
                                            height: '90vh'
                                          }}>
                                            <img
                                              src={item.quoted_user?.image}
                                              style={{
                                                maxWidth: '100%',
                                                maxHeight: '100%',
                                                width: 'auto',
                                                height: 'auto',
                                                objectFit: 'contain'
                                              }}
                                              alt="Quoted tweet image fullscreen"
                                            />
                                          </div>
                                        ),
                                        width: 'max-content',
                                        footer: null
                                      });
                                    }}
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      {translatedTitles[item.id] && (
                        <div style={{
                          color: '#fff',
                          fontSize: '18px',
                          padding: '8px 12px',
                          backgroundColor: 'rgba(255, 255, 255, 0.04)',
                          borderRadius: '6px',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                        }}>
                          {translatedTitles[item.id]}
                        </div>
                      )}

                      <div style={{
                        color: '#f0f0f0',
                        fontSize: '12px',
                        textAlign: 'right',
                        display: 'flex',
                        justifyContent: 'flex-end',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        {/* 添加头像 */}
                        {item.icon && (
                          <img
                            src={item.icon}
                            alt="source icon"
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '5%',
                              objectFit: 'cover',
                              marginRight: '4px',
                              cursor: 'pointer'
                            }}
                            onClick={() => {
                              Modal.info({
                                icon: null,
                                maskClosable: true,
                                content: (
                                  <div style={{
                                    display: 'flex',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    margin: '-24px'
                                  }}>
                                    <img
                                      src={item.icon}
                                      style={{
                                        width: '128px',
                                        height: '128px',
                                        borderRadius: '50%',
                                        objectFit: 'cover'
                                      }}
                                      alt="source icon large"
                                    />
                                  </div>
                                ),
                                width: 'max-content',
                                footer: null
                              });
                            }}
                          />
                        )}
                        {/* 来源链接 */}
                        {item.url ? (
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              color: '#f0f0f0',
                              textDecoration: 'none'
                            }}
                          >
                            {item.from || 'Source'}
                          </a>
                        ) : (
                          <span style={{ color: '#f0f0f0' }}>
                            {item.from || 'Source'}
                          </span>
                        )}
                        {/* 时间标签 - 显示时分秒和处理时间 */}
                        <span>
                          {new Date(item.timestamp).toLocaleString('zh-CN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                            hour12: false
                          })}.{new Date(item.timestamp).getMilliseconds().toString().padStart(3, '0')}
                          {item.handle_time && (
                            <span style={{ color: '#52c41a', marginLeft: '4px' }}>
                              +{item.handle_time}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    backgroundColor: 'rgba(0, 0, 0, 0.02)',
                    padding: '8px',
                    borderRadius: '4px'
                  }}>
                    {renderCoinMatches(item)}

                    {/* 合并显示所有关键词 */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {/* 新闻关键词 */}
                      {item.keyword_matches?.matches?.news?.map((match, index) => (
                        <Tag
                          key={`news-${index}`}
                          color={keywordColors.news}
                        >
                          {match.keyword}
                        </Tag>
                      ))}
                      {/* 做多关键词 */}
                      {item.keyword_matches?.matches?.long?.map((match, index) => (
                        <Tag
                          key={`long-${index}`}
                          color={keywordColors.long}
                        >
                          {`${match.keyword}${match.weight !== 1 ? ` (${match.weight})` : ''}`}
                        </Tag>
                      ))}
                      {/* 做空关键词 */}
                      {item.keyword_matches?.matches?.short?.map((match, index) => (
                        <Tag
                          key={`short-${index}`}
                          color={keywordColors.short}
                        >
                          {`${match.keyword}${match.weight !== 1 ? ` (${match.weight})` : ''}`}
                        </Tag>
                      ))}
                      {/* 忽略关键词 */}
                      {item.keyword_matches?.matches?.ignore?.map((match, index) => (
                        <Tag
                          key={`ignore-${index}`}
                          color={keywordColors.ignore}
                        >
                          {`${match.keyword}${match.weight !== 1 ? ` (${match.weight})` : ''}`}
                        </Tag>
                      ))}
                    </div>
                  </div>
                </div>
              </List.Item>
            )}
          </VirtualList>
        )}
      </div>
      <AnimatePresence>
        {showScrollButton && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            style={{
              position: 'absolute',
              bottom: '20px',
              left: '20px',
              zIndex: 1000
            }}
          >
            <Button
              type="primary"
              shape="circle"
              icon={<VerticalAlignTopOutlined />}
              onClick={scrollToTop}
              style={{
                backgroundColor: '#1890ff',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
              }}
            />
          </motion.div>
        )}
        {showScrollButton && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            style={{
              position: 'absolute',
              bottom: '20px',
              right: '20px',
              zIndex: 1000
            }}
          >
            <Button
              type="primary"
              shape="circle"
              icon={<VerticalAlignBottomOutlined />}
              onClick={scrollToBottom}
              style={{
                backgroundColor: '#1890ff',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <Modal
        title="本地配置设置"
        open={isSettingsModalVisible}
        onCancel={() => setIsSettingsModalVisible(false)}
        footer={null}
        width={400}
      >
        <LocalSettings />
      </Modal>
      <Modal
        title="快速交易"
        open={isOrderModalVisible}
        onCancel={() => setIsOrderModalVisible(false)}
        footer={null}
        width={750}
        maskClosable={false}
        mask={false}
        keyboard={false}
        wrapClassName="quick-trade-modal"
        style={{
          margin: 0,
          padding: 0,
          borderRadius: '12px',
          maxHeight: 'calc(100vh - 40px)',
          overflowY: 'auto'
        }}
        getContainer={false}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Results Display Area */}
          <div style={{
            // maxHeight: '300px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            {selectedSymbols && selectedSymbols.map((match, index) => (
              <div
                key={`${match.symbol}-${index}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  padding: '8px',
                  border: '1px solid #303030',
                  borderRadius: '8px',
                  backgroundColor: '#1f1f1f'
                }}
              >
                {/* 显示币种名称 */}
                <div style={{ color: '#f0f0f0', fontWeight: 'bold', marginBottom: '4px' }}>
                  {match.symbol}
                </div>
                
                {/* Binance 期货 */}
                {match.binance_futures && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '160px auto',
                    alignItems: 'center',
                    gap: '16px'
                  }}>
                    <div style={{
                      justifySelf: 'end',
                      minWidth: '160px',
                      width: 'auto',
                      overflow: 'visible'
                    }}>
                      <SymbolPriceTag
                        exchange="binance"
                        symbol={match.binance_futures}
                        onClick={() => handleSymbolClick('binance', match.binance_futures || '')}
                        initialPrice={prices?.futures?.[match.binance_futures]}
                      />
                    </div>
                    <OrderButtons symbol={match.binance_futures} leverage={config?.futures_leverage || 5} />
                  </div>
                )}
                
                {/* Bybit 永续 */}
                {(match.bybit_perps&&!match.binance_futures) && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '160px auto',
                    alignItems: 'center',
                    gap: '16px',
                    marginTop: match.binance_futures ? '8px' : '0'
                  }}>
                    <div style={{
                      justifySelf: 'end',
                      minWidth: '160px',
                      width: 'auto',
                      overflow: 'visible'
                    }}>
                      <SymbolPriceTag
                        exchange="bybit"
                        symbol={match.bybit_perps}
                        onClick={() => handleSymbolClick('bybit', match.bybit_perps || '')}
                        initialPrice={prices?.bybit_futures?.[match.bybit_perps]}
                      />
                    </div>
                    <BybitOrderButtons symbol={match.bybit_perps} leverage={config?.futures_leverage || 5} />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Search Input */}
          <Input
            ref={searchInputRef}
            placeholder="输入币种名称搜索合约"
            onChange={(e) => {
              const value = e.target.value;
              setQuickSearch(value); // 更新输入值状态
              if (!value) {
                setSelectedSymbols(null);
                return;
              }
              const matches = handleCoinInputChange(e).slice(0, 10);
              if (matches && matches.length > 0) {
                setSelectedSymbols(matches);
              } else {
                setSelectedSymbols([]);
              }
            }}
            style={{ marginTop: 'auto' }}
            value={quickSearch}
          />
        </div>
      </Modal>
    </div>
  );
};
