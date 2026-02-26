import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createChart, IChartApi, ISeriesApi, CandlestickData } from 'lightweight-charts';
import { Button, Tag } from 'antd';
import { message } from 'antd';
import { orderApi, type FuturesPositionRequest, type SpotPositionRequest, type BybitOrderRequest } from '../services/orderApi';
import { accountApi, type AccountPositions } from '../services/accountApi';
import { useNavigate } from 'react-router-dom';
import { eventBus } from '../services/eventBus';
import { useGlobalStore } from '../stores/globalStore';

interface KlineChartProps {
  symbol: string;
  interval: string;
  type: string;
  data?: CandlestickData[];
  width?: number;
  height?: number;
}

export const KlineChart: React.FC<KlineChartProps> = ({
  symbol,
  interval,
  type,
}) => {
  const { spotSymbolsInfo, futuresSymbolsInfo, bybitSymbolsInfo } = useGlobalStore();
  // 1. 基础状态
  const [data, setData] = useState<CandlestickData[]>([]);
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const priceLineRef = useRef<ReturnType<ISeriesApi<"Candlestick">["createPriceLine"]> | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // 新增状态来存储最新价格
  const [latestPrice, setLatestPrice] = useState<number | null>(null);
  const [positionSize, setPositionSize] = useState<number | undefined>(undefined);
  const [lockedAmt, setLockedAmt] = useState<number | null>(null);
  const [leverage, setLeverage] = useState<number | undefined>(undefined);
  const [entryPrice, setEntryPrice] = useState<number | undefined>(undefined);
  const [accountPositions, setAccountPositions] = useState<AccountPositions | null>(null);
  const navigate = useNavigate();
  // 添加一个更新持仓信息的函数
  const updatePositionInfo = useCallback(() => {
    if (!accountPositions) {
      return;
    }

    if (type === 'spot') {
      const spotPosition = accountPositions.spot.find(
        pos => pos.symbol === symbol.replace('USDT', '')
      );
      const posAmt = spotPosition ? parseFloat(spotPosition.positionAmt) : 0;
      const lockAmt = spotPosition ? parseFloat(spotPosition.lockedAmt) : 0;

      // 只有在有实际持仓或冻结金额时才设置值，否则重置为null
      setPositionSize(posAmt !== 0 ? posAmt : undefined);
      setLockedAmt(lockAmt !== 0 ? lockAmt : null);
      setEntryPrice(spotPosition && posAmt !== 0 ? parseFloat(spotPosition.entryPrice) : undefined);
    } else if (type === 'binance_futures') {
      const futuresPosition = accountPositions.futures.find(
        pos => pos.symbol === symbol
      );
      const posAmt = futuresPosition ? parseFloat(futuresPosition.positionAmt) : 0;

      // 只有在有实际持仓时才设置值，否则重置为null
      setPositionSize(posAmt !== 0 ? posAmt : undefined);
      setLeverage(futuresPosition && posAmt !== 0 ? parseFloat(futuresPosition.leverage) : undefined);
      setLockedAmt(null);
      setEntryPrice(futuresPosition && posAmt !== 0 ? parseFloat(futuresPosition.entryPrice) : undefined);
    } else if (type === 'bybit_futures') {
      const bybitPosition = accountPositions.bybit_futures.find(
        pos => pos.symbol === symbol
      );

      const posAmt = bybitPosition ? bybitPosition.positionSide === 'LONG' ? parseFloat(bybitPosition.positionAmt) : -parseFloat(bybitPosition.positionAmt) : 0;


      // 只有在有实际持仓时才设置值，否则重置为null
      setPositionSize(posAmt !== 0 ? posAmt : undefined);
      setLeverage(bybitPosition && posAmt !== 0 ? parseFloat(bybitPosition.leverage) : undefined);
      setLockedAmt(null);
      setEntryPrice(bybitPosition && posAmt !== 0 ? parseFloat(bybitPosition.entryPrice) : undefined);
    }
  }, [accountPositions, symbol, type]);
  // 添加获取账户持仓信息的函数
  const fetchAccountPositions = useCallback(async () => {
    try {
      const response = await accountApi.getPositions();
      if (response.data) {
        setAccountPositions(response.data);
        // 根据当前symbol和type过滤出对应的持仓信息
        if (type === 'spot') {
          const spotPosition = response.data.spot.find(
            pos => pos.symbol === symbol.replace('USDT', '')
          );
          if (spotPosition) {
            // 更新相关状态...
            setPositionSize(parseFloat(spotPosition.positionAmt));
            setLockedAmt(parseFloat(spotPosition.lockedAmt));
            setEntryPrice(undefined);
          } else {
            setPositionSize(undefined);
            setLockedAmt(null);
            setEntryPrice(undefined);
          }
        } else if (type==='binance_futures') {
          const futuresPosition = response.data.futures.find(
            pos => pos.symbol === symbol
          );
          if (futuresPosition) {
            // 更新相关状态...
            setPositionSize(parseFloat(futuresPosition.positionAmt));
            setEntryPrice(parseFloat(futuresPosition.entryPrice));
            setLockedAmt(null);
            setLeverage(Number(futuresPosition.leverage))
          } else {
            setPositionSize(undefined);
            setEntryPrice(undefined);
          }
        } else if (type === 'bybit_futures') {
          const bybitPosition = response.data.bybit_futures.find(
            pos => pos.symbol === symbol
          );
          if (bybitPosition) {
            // 更新相关状态...
            setPositionSize(bybitPosition.positionSide === 'LONG' ? parseFloat(bybitPosition.positionAmt) : -parseFloat(bybitPosition.positionAmt));
            setEntryPrice(parseFloat(bybitPosition.entryPrice));
            setLockedAmt(null);
            setLeverage(Number(bybitPosition.leverage))
          } else {
            setPositionSize(undefined);
            setEntryPrice(undefined);
          }
        }
      }
      // updatePositionInfo();
    } catch (error) {
      console.error('获取账户持仓信息失败:', error);
    }
  }, [symbol, type]);
  // 添加事件监听和初始化
  useEffect(() => {
    // 初始加载持仓信息
    fetchAccountPositions();

    // 使用防抖处理账户更新事件
    const debounceTime = 300; // 300毫秒的防抖时间
    let debounceTimer: NodeJS.Timeout | null = null;

    const handleAccountUpdate = () => {
      console.log('klinechart account update');

      // 清除之前的定时器
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }

      // 设置新的定时器
      debounceTimer = setTimeout(() => {
        fetchAccountPositions();
      }, debounceTime);
    };

    eventBus.on('accountUpdate', handleAccountUpdate);

    return () => {
      eventBus.off('accountUpdate', handleAccountUpdate);
      // 清理定时器
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    };
  }, [fetchAccountPositions]);
  // 2. 加载历史数据
  const loadHistoricalData = useCallback(async () => {
    try {
      console.log(`Loading historical data for ${symbol}@${interval} (${type})`);
      let baseUrl;
      let queryParams;

      if (type === 'spot') {
        baseUrl = 'https://api.binance.com/api/v3/klines';
        queryParams = `symbol=${symbol}&interval=${interval}&limit=1000`;
      } else if (type === 'bybit_futures') {
        baseUrl = 'https://api.bybit.com/v5/market/kline';
        // Bybit interval mapping: 1,3,5,15,30,60,120,240,360,720,D,W,M
        const bybitInterval = interval === '1d' ? 'D' : interval.replace('m', '');
        queryParams = `category=linear&symbol=${symbol.toUpperCase()}&interval=${bybitInterval}&limit=1000`;
      } else {  
        baseUrl = 'https://fapi.binance.com/fapi/v1/klines';
        queryParams = `symbol=${symbol}&interval=${interval}&limit=1000`;
      }

      const response = await fetch(`${baseUrl}?${queryParams}`);
      const rawData = await response.json();
      // console.log('Bybit API response:', rawData);

      let formattedData;
      if (type === 'bybit_futures') {
        formattedData = rawData.result.list.reverse().map((item: any) => ({
          time: parseInt(item[0]) / 1000,
          open: parseFloat(item[1]),
          high: parseFloat(item[2]),
          low: parseFloat(item[3]),
          close: parseFloat(item[4]),
          volume: parseFloat(item[5])
        }));
      } else {
        formattedData = rawData.map((item: any) => ({
          time: item[0] / 1000,
          open: parseFloat(item[1]),
          high: parseFloat(item[2]),
          low: parseFloat(item[3]),
          close: parseFloat(item[4]),
          volume: parseFloat(item[5])
        }));
      }

      setData(formattedData);
    } catch (error) {
      console.error('Failed to load historical data:', error);
    }
  }, [symbol, interval, type]);

  // 3. WebSocket 订阅
  const setupWebSocket = useCallback(() => {
    // 确定WebSocket URL
    const wsUrl = type === 'spot'
      ? 'wss://stream.binance.com:9443/ws'
      : type === 'bybit_futures'
        ? 'wss://stream.bybit.com/v5/public/linear'
        : 'wss://fstream.binance.com/ws';

    const streamName = type === 'bybit_futures'
      ? `kline.${interval.replace('m', '')}.${symbol.toUpperCase()}`
      : `${symbol.toLowerCase()}@kline_${interval}`;

    let currentWs = wsRef.current;

    // 如果当前没有WebSocket连接，或者type改变导致URL不同，创建新的连接
    if (!currentWs || currentWs.url !== wsUrl || currentWs.readyState !== WebSocket.OPEN) {
      if (currentWs) {
        currentWs.close();
        wsRef.current = null;
      }

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        if (type === 'bybit_futures') {
          ws.send(JSON.stringify({
            op: 'subscribe',
            args: [streamName],
            req_id: Date.now().toString()
          }));
        } else {
          ws.send(JSON.stringify({
            method: 'SUBSCRIBE',
            params: [streamName],
            id: 1
          }));
        }
      };

      ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (type === 'bybit_futures') {
          if (message.topic && message.topic.startsWith('kline.') && message.data && message.data[0]) {
            const data = message.data[0];
            const newKline = {
              time: Math.floor(parseInt(data.start) / 1000),
              open: parseFloat(data.open),
              high: parseFloat(data.high),
              low: parseFloat(data.low),
              close: parseFloat(data.close),
              volume: parseFloat(data.volume)
            };

            setLatestPrice(newKline.close);
            // 更新K线图数据
            candlestickSeriesRef.current?.update(newKline);
            // 更新成交量数据
            volumeSeriesRef.current?.update({
              time: newKline.time,
              value: newKline.volume,
              color: newKline.close >= newKline.open ? '#26a69a' : '#ef5350'
            });
          }
        } else if (message.e === 'kline') {
          const k = message.k;
          const newKline = {
            time: k.t / 1000,
            open: parseFloat(k.o),
            high: parseFloat(k.h),
            low: parseFloat(k.l),
            close: parseFloat(k.c),
            volume: parseFloat(k.v)
          };

          setLatestPrice(newKline.close);
          setData(prev => {
            const index = prev.findIndex(item => item.time === newKline.time);
            if (index !== -1) {
              const updated = [...prev];
              updated[index] = newKline;
              // 更新K线图数据
              candlestickSeriesRef.current?.update(newKline);
              // 更新成交量数据
              volumeSeriesRef.current?.update({
                time: newKline.time,
                value: newKline.volume,
                color: newKline.close >= newKline.open ? '#26a69a' : '#ef5350'
              });
              return updated;
            }
            // 更新K线图数据
            candlestickSeriesRef.current?.update(newKline);
            // 更新成交量数据
            volumeSeriesRef.current?.update({
              time: newKline.time,
              value: newKline.volume,
              color: newKline.close >= newKline.open ? '#26a69a' : '#ef5350'
            });
            return [...prev, newKline].sort((a, b) => a.time - b.time);
          });
        }
      };

      return () => {
        if (ws.readyState === WebSocket.OPEN) {
          if (type === 'bybit_futures') {
            ws.send(JSON.stringify({
              op: 'unsubscribe',
              args: [streamName],
              req_id: Date.now().toString()
            }));
          } else {
            ws.send(JSON.stringify({
              method: 'UNSUBSCRIBE',
              params: [streamName],
              id: 1
            }));
          }
          ws.close();
        }
      };
    }

    // 如果WebSocket连接存在且可用，只需要更新订阅
    if (currentWs.readyState === WebSocket.OPEN) {
      // 取消所有现有订阅
      if (type === 'bybit_futures') {
        currentWs.send(JSON.stringify({
          op: 'unsubscribe',
          args: [`${symbol.toLowerCase()}@kline_${interval}`],
          req_id: Date.now().toString()
        }));

        // 订阅新的交易对和周期
        currentWs.send(JSON.stringify({
          op: 'subscribe',
          args: [streamName],
          req_id: Date.now().toString()
        }));
      } else {
        currentWs.send(JSON.stringify({
          method: 'UNSUBSCRIBE',
          params: [`${symbol.toLowerCase()}@kline_${interval}`],
          id: 1
        }));

        // 订阅新的交易对和周期
        currentWs.send(JSON.stringify({
          method: 'SUBSCRIBE',
          params: [streamName],
          id: 2
        }));
      }
    }

    return () => {
      // 清理函数只在组件卸载时关闭连接
      if (currentWs && currentWs.readyState === WebSocket.OPEN) {
        if (type === 'bybit_futures') {
          currentWs.send(JSON.stringify({
            op: 'unsubscribe',
            args: [streamName],
            req_id: Date.now().toString()
          }));
        } else {
          currentWs.send(JSON.stringify({
            method: 'UNSUBSCRIBE',
            params: [streamName],
            id: 3
          }));
        }
      }
    };
  }, [symbol, interval, type]);

  // 添加精度控制辅助函数
  const getPriceFormat = (symbol: string) => {
    if (type === 'bybit_futures') {
      // Bybit 合约的精度处理
      const symbolInfo = futuresSymbolsInfo[symbol];
      if (!symbolInfo) return { precision: 8, minMove: 1/100000000 };
      console.log('symbolInfo:', symbolInfo);
      // Bybit 使用 priceScale 来表示价格精度
      if (symbolInfo.tickSize) {
      const tickSize = Number(symbolInfo.tickSize);
      const decimalPart = tickSize.toString().split('.')[1];
      return {
        precision: decimalPart ? decimalPart.length : 8,
        minMove: tickSize,
      };
    }
      return { precision: 8, minMove: 1/100000000 };
    }
    
    // 现有的 Binance 精度处理逻辑
    const symbolInfo = type === 'spot' ? spotSymbolsInfo[symbol] : futuresSymbolsInfo[symbol];
    if (!symbolInfo) return { precision: 8 };
    if (symbolInfo.tickSize) {
      const tickSize = Number(symbolInfo.tickSize);
      const decimalPart = tickSize.toString().split('.')[1];
      return {
        precision: decimalPart ? decimalPart.length : 8,
        minMove: tickSize,
      };
    }
    return { precision: 8, minMove: 1/100000000 };
  };

  // 添加symbolInfo加载检查
  const isSymbolInfoReady = useCallback(() => {
    if (type === 'spot') {
      return Object.keys(spotSymbolsInfo).length > 0;
    } else {
      return Object.keys(futuresSymbolsInfo).length > 0;
    }
  }, [spotSymbolsInfo, futuresSymbolsInfo, type]);
  const createEntryPriceLine = (
    series: ISeriesApi<"Candlestick">,
    price: number | undefined | null
  ) => {
    // 如果已经存在价格线，先移除它
    if (priceLineRef.current) {
      try {
        series.removePriceLine(priceLineRef.current);
        priceLineRef.current = null;
      } catch (error) {
        console.warn("移除旧的入场价格线失败:", error);
      }
    }
    if (price !== null && price !== undefined && !isNaN(Number(price))) {
      priceLineRef.current = series.createPriceLine({
        price: Number(price),
        color: 'blue',
        lineWidth: 2,
        lineStyle: 0,
        axisLabelVisible: true,
        title: '',
      });
    }
  };

  // 简化后的 useEffect，用于周期性更新 entryPrice 线
  useEffect(() => {
    const intervalId = setInterval(() => {
      // 确保图表系列存在
      if (candlestickSeriesRef.current && typeof entryPrice === 'number' && !isNaN(entryPrice)) {
        // 直接调用创建/更新价格线的函数
        // 再次提醒：请确保 createEntryPriceLine 能够正确处理线的创建/更新，避免重复创建
        createEntryPriceLine(candlestickSeriesRef.current, entryPrice);
      } else {
        // 如果存在价格线则移除它
        if (priceLineRef.current) {
          try {
            candlestickSeriesRef.current?.removePriceLine(priceLineRef.current);
            priceLineRef.current = null;
          } catch (error) {
            console.warn("移除旧的入场价格线失败:", error);
          }
        }
      }
    }, 1000); // 每秒执行一次

    // 清理函数：在组件卸载或依赖项变化时清除定时器
    return () => {
      clearInterval(intervalId);
    };
  }, [entryPrice]); // 依赖项中只包含 entryPrice

  // 4. 图表初始化
  const initChart = useCallback(() => {
    if (!chartContainerRef.current || !isSymbolInfoReady()) return;

    if (chartRef.current) {
      chartRef.current.remove();
    }

    const chart = createChart(chartContainerRef.current, {
      rightPriceScale: {
        scaleMargins: {
          top: 0.1,
          bottom: 0.2,
        },
      },
      leftPriceScale: {
        visible: true,
        scaleMargins: {
          top: 0.8,
          bottom: 0,
        },
      },
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight,
      layout: {
        background: { color: '#1f1f1f' },
        textColor: '#DDD',
      },
      grid: {
        vertLines: { color: '#2B2B43' },
        horzLines: { color: '#2B2B43' },
      },
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
        tickMarkFormatter: (time: number) => {
          const date = new Date(time * 1000);
          return date.toLocaleString('zh-CN', {
            timeZone: 'Asia/Shanghai',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
          });
        },
      },
      crosshair: {
        mode: 1,
        vertLine: {
          width: 1,
          color: '#C3BCDB44',
          style: 0,
        },
        horzLine: {
          width: 1,
          color: '#C3BCDB44',
          style: 0,
        },
      },
      localization: {
        locale: 'zh-CN',
        timeFormatter: (time: number) => {
          const date = new Date(time * 1000);
          return date.toLocaleString('zh-CN', {
            timeZone: 'Asia/Shanghai',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
          });
        },
      },
    });

    chartRef.current = chart;
    const series = chart.addCandlestickSeries({
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderVisible: false,
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
      priceFormat: {
        type: 'price',
        ...getPriceFormat(symbol),
      },
    });
    candlestickSeriesRef.current = series;

    // 添加成交量系列
    volumeSeriesRef.current = chart.addHistogramSeries({
      color: '#26a69a',
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: 'left',
    });
    // 更新数据
    candlestickSeriesRef.current.setData(data);

    // 添加悬浮信息
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.display = 'none';
    container.style.padding = '8px';
    container.style.backgroundColor = 'rgba(31, 31, 31, 0.9)';
    container.style.color = 'white';
    container.style.border = '1px solid #2B2B43';
    container.style.borderRadius = '4px';
    container.style.fontSize = '12px';
    container.style.zIndex = '1000';
    chartContainerRef.current.appendChild(container);

    chart.subscribeCrosshairMove(param => {
      if (
        param.point === undefined ||
        !param.time ||
        param.point.x < 0 ||
        param.point.x > chartContainerRef.current!.clientWidth ||
        param.point.y < 0 ||
        param.point.y > chartContainerRef.current!.clientHeight
      ) {
        container.style.display = 'none';
      } else {
        const data = param.seriesData.get(series) as CandlestickData;
        if (!data) {
          container.style.display = 'none';
          return;
        }

        const date = new Date(param.time * 1000);
        const dateStr = date.toLocaleString('zh-CN', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        });

        const percentage = ((data.close - data.open) / data.open * 100).toFixed(2);
        const color = data.close >= data.open ? '#26a69a' : '#ef5350';

        container.innerHTML = `
          <div>时间: ${dateStr}</div>
          <div>开盘: ${data.open}</div>
          <div>最高: ${data.high}</div>
          <div>最低: ${data.low}</div>
          <div>收盘: ${data.close}</div>
          <div style="color: ${color}">涨跌: ${percentage}%</div>
        `;

        container.style.display = 'block';
        const left = param.point.x + 70 > chartContainerRef.current!.clientWidth
          ? param.point.x - container.clientWidth - 10
          : param.point.x + 10;
        const top = param.point.y + container.clientHeight + 10 > chartContainerRef.current!.clientHeight
          ? param.point.y - container.clientHeight - 10
          : param.point.y + 10;

        container.style.left = left + 'px';
        container.style.top = top + 'px';
      }
    });

    return () => {
      container.remove();
      chart.remove();
      chartRef.current = null;
      candlestickSeriesRef.current = null;
    };
  }, [symbol, isSymbolInfoReady]);

  // 5. 数据更新时更新图表
  useEffect(() => {
    if (!candlestickSeriesRef.current) return;

    // 记录当前的时间范围
    const timeScale = chartRef.current?.timeScale();
    const currentVisibleRange = timeScale?.getVisibleLogicalRange();

    // 更新数据
    candlestickSeriesRef.current.setData(data);
        // 设置成交量柱状图颜色
    const volumeData = data.map(item => ({
      time: item.time,
      value: item.volume,
      color: item.close >= item.open ? '#26a69a' : '#ef5350'
    }));
    volumeSeriesRef.current.setData(volumeData);

    // 只在首次加载数据时自动适配内容
    if (data.length > 0 && !currentVisibleRange) {
      requestAnimationFrame(() => {
        // 滚动到最新的K线
        timeScale?.scrollToRealTime();
      });
    }
  }, [data]);

  // 6. symbol 或 interval 变化时重新初始化
  useEffect(() => {
    if (!isSymbolInfoReady()) {
      return;
    }

    console.log(`Symbol or interval changed: ${symbol}@${interval}`);

    // 清理旧的数据和连接
    setData([]);
    if (wsRef.current) {
      wsRef.current.close();
    }
    // 持仓信息变换
    updatePositionInfo();

    // 初始化图表
    const cleanupChart = initChart();

    // 持仓信息变换
    fetchAccountPositions();
    // 加载新数据
    loadHistoricalData().then(() => {
      // 数据加载完成后，滚动到最新的K线
      requestAnimationFrame(() => {
        chartRef.current?.timeScale().scrollToRealTime();
      });
    });

    // 设置新的 WebSocket
    const cleanupWs = setupWebSocket();

    return () => {
      cleanupChart?.();
      cleanupWs?.();
    };
  }, [symbol, interval, initChart, loadHistoricalData, setupWebSocket, fetchAccountPositions, isSymbolInfoReady]);

  // 添加计算未实现盈亏和回报率的函数
  const calculateUnrealizedPnl = (
    entryPrice: number | undefined,
    latestPrice: number | null,
    positionSize: number | undefined,
    leverage: number | undefined
  ): string => {
    if (!entryPrice || !latestPrice || !positionSize || !leverage) return 'N/A';

    const positionAmt = positionSize;
    const profit = (latestPrice - entryPrice) * positionAmt;
    const initialInvestment = (entryPrice * Math.abs(positionAmt)) / leverage;
    const roi = initialInvestment !== 0 ? (profit / initialInvestment) * 100 : 0;

    return `${profit.toFixed(2)} U (${roi.toFixed(2)}%)`;
  };
  const handleClosePosition = async () => {
    if (type === 'binance_futures') {
      handleCloseFuturesPosition();
    } else if (type === 'bybit_futures') {
      handleCloseBybitFuturesPosition();
    }
  };
  const handleCloseBybitFuturesPosition = async () => {
    if (!symbol || !positionSize || !entryPrice || !leverage) {
      message.error('缺少必要的平仓信息');
      return;
    }
    try {
      const request: BybitOrderRequest = {
        category: 'linear',
        symbol: symbol.replace('/', '').replace('永续', ''),
        side: Number(positionSize) > 0 ? 'Sell' : 'Buy', // 如果是多仓，卖出平仓；如果是空仓，买入平仓
        order_type: 'Market',
        qty: Math.abs(Number(positionSize)).toString(),
        reduce_only: true,
        position_idx: Number(positionSize) > 0 ? 1 : 2,
      };

      const response = await orderApi.placeBybitOrder(request);
      
      if (response.data.success && response.data.data.retCode === 0) {
        message.success('Bybit平仓订单已提交');
        // navigate('/orders');
      } else {
        // 显示具体的错误信息
        const errorMsg = response.data.data.retMsg || '未知错误';
        const errorCode = response.data.data.retCode || '';
        message.error(`Bybit平仓失败 [${errorCode}]: ${errorMsg}`);
      }
    } catch (error) {
      console.error('Bybit平仓操作失败:', error);
      message.error('Bybit平仓操作失败');
    }
  };
  // 添加平仓处理函数
  const handleCloseFuturesPosition = async () => {
    if (!symbol || !positionSize || !entryPrice || !leverage) {
      message.error('缺少必要的平仓信息');
      return;
    }

    try {
      const request: FuturesPositionRequest = {
        symbol: symbol.replace('/', '').replace('永续', ''),
        side: Number(positionSize) > 0 ? 'SELL' : 'BUY', // 如果是多头，卖出平仓；如果是空头，买入平仓
        order_type: 'MARKET',
        quantity: Math.abs(Number(positionSize)).toString(),
        position_side: Number(positionSize) > 0 ? 'LONG' : 'SHORT',
      };

      const response = await orderApi.futuresPosition(request);
      if (response.data.data?.status === 200) {
        message.success('平仓订单已提交');
        // navigate('/orders');
      } else {
        message.error(`平仓失败: ${response.data.data.error?.msg || '未知错误'}`);
      }
    } catch (error) {
      console.error('平仓操作失败:', error);
      message.error('平仓操作失败');
    }
  };

  // 添加处理函数
  const handleSpotSell = async () => {
    if (!symbol || !positionSize) {
      message.error('缺少必要的卖出信息');
      return;
    }

    try {
      const request: SpotPositionRequest = {
        symbol: symbol.replace('/', ''),
        side: 'SELL',
        order_type: 'MARKET',
        quantity: String(positionSize),
      };

      const response = await orderApi.spotPosition(request);

      if (response.data.data.status === 200) {
        message.success('卖出订单已提交');
        navigate('/orders');
      } else {
        message.error(`卖出失败: ${response.data.data.error?.msg || '未知错误'}`);
      }
    } catch (error) {
      console.error('卖出操作失败:', error);
      message.error('卖出操作失败');
    }
  };

  const handleUnfreeze = async () => {
    if (!symbol) {
      message.error('缺少必要的解冻信息');
      return;
    }

    try {
      const response = await orderApi.cancelAllSpotOrders({
        symbol: symbol.replace('/', ''),
      });

      if (response.data.data.status === 200) {
        message.success('已解冻所有挂单');
        // navigate('/orders');
      } else {
        message.error(`解冻失败: ${response.data.data.error?.msg || '未知错误'}`);
      }
    } catch (error) {
      console.error('解冻操作失败:', error);
      message.error('解冻操作失败');
    }
  };

  if (!isSymbolInfoReady()) {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1f1f1f',
        color: '#DDD'
      }}>
        加载中...
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', zIndex: 9999 }}>
      {/* 在图表上方展示信息 */}
      <div style={{ padding: '10px', backgroundColor: '#1f1f1f', color: '#999', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span>{type === 'spot' ? '现货' : '合约'}{leverage && <Tag color="orange">{leverage}x</Tag>}|</span>
          {positionSize && <span> | 持仓: {positionSize}|</span>}
          {lockedAmt && <span> | 冻结: {lockedAmt}|</span>}
          {entryPrice && <span> | 入场价: {entryPrice}|</span>}
          {latestPrice !== null && <span> | 最新价: {latestPrice}|</span>}
          {(type === 'binance_futures'||type === 'bybit_futures') && (
            <span>
              | 盈亏(回报率):
              <span style={{ color: calculateUnrealizedPnl(entryPrice, latestPrice, positionSize, leverage).includes('-') ? '#ef5350' : '#26a69a' }}>
                {calculateUnrealizedPnl(entryPrice, latestPrice, positionSize, leverage).includes('-') ? '' : '+'}
                {calculateUnrealizedPnl(entryPrice, latestPrice, positionSize, leverage)}
                |</span>
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {(type === 'binance_futures' || type === 'bybit_futures') && positionSize && Number(positionSize) !== 0 && (
            <Button
              size="small"
              danger
              onClick={handleClosePosition}
            >
              平仓
            </Button>
          )}
          {type === 'spot' && (
            <>
              {lockedAmt && Number(lockedAmt) !== 0 && (
                <Button
                  size="small"
                  danger
                  onClick={handleUnfreeze}
                >
                  解冻
                </Button>
              )}
              {positionSize && Number(positionSize) !== 0 && (
                <Button
                  size="small"
                  danger
                  onClick={handleSpotSell}
                >
                  卖出
                </Button>
              )}
            </>
          )}
        </div>
      </div>
      <div
        ref={chartContainerRef}
        style={{
          width: '100%',
          height: 'calc(100% - 60px)', // 调整高度以适应信息栏
          position: 'absolute',
          top: '60px', // 确保图表在信息栏下方
        }}
      />
    </div>
  );
};