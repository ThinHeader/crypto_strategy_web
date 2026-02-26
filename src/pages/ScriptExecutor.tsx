import React, { useState, useCallback } from 'react';
import { Tabs, Typography, Card, Button, Tooltip, Descriptions } from 'antd';
// 导入新创建的组件
import ScriptStrategy from '../components/ScriptStrategy';
import ScriptExecutorContent from '../components/ScriptExecutorContent';

const { Text } = Typography;
import { CheckOutlined, CopyOutlined } from '@ant-design/icons';
import { message } from 'antd';

// 函数分组数据
const functionGroups = [
  {
    id: 'inner',
    name: '内置变量',
    functions: [
      {
        name: '',
        params: '',
        description: '一些内置变量的描述，用于在脚本中使用',
        parameters: [
          {
            name: 'news_title',
            type: 'String',
            description: '新闻标题'
          },
          {
            name: 'news_id',
            type: 'String',
            description: '新闻ID'
          },
          {
            name: 'news_source',
            type: 'String',
            description: '新闻来源'
          },
          {
            name: 'time',
            type: 'Int',
            description: '新闻发布时间，Unix时间戳，单位毫秒'
          },
          {
            name: 'from',
            type: 'String',
            description: '新闻WS来源，例如 "tree"'
          },
        ]
      }
    ]
  },
  {
    id: 'basic',
    name: '基础函数',
    functions: [
      {
        name: 'sleep',
        params: 'milliseconds: Int',
        description: '暂停脚本执行指定的毫秒数',
        parameters: [
          {
            name: 'milliseconds',
            type: 'Int',
            description: '要暂停的毫秒数，必须大于0'
          }
        ]
      },
      {
        name: 'push_msg',
        params: 'msg: String',
        description: '外部推送消息',
        parameters: [
          {
            name: 'msg',
            type: 'String',
            description: '要推送的消息内容'
          }
        ]
      }
    ]
  },
  {
    id: 'log',
    name: '日志函数',
    functions: [
      {
        name: 'log',
        params: 'message: Any',
        description: '记录普通日志信息，支持任意数据类型',
        parameters: [
          {
            name: 'message',
            type: 'Any',
            description: '要记录的信息，可以是任意数据类型'
          }
        ]
      },
      {
        name: 'log_debug',
        params: 'message: Any',
        description: '记录调试级别日志，支持任意数据类型',
        parameters: [
          {
            name: 'message',
            type: 'Any',
            description: '要记录的调试信息，可以是任意数据类型'
          }
        ]
      },
      {
        name: 'log_error',
        params: 'message: Any',
        description: '记录错误级别日志，支持任意数据类型',
        parameters: [
          {
            name: 'message',
            type: 'Any',
            description: '要记录的错误信息，可以是任意数据类型'
          }
        ]
      }
    ]
  },
  {
    id: 'coin',
    name: '币种相关函数',
    functions: [
      {
        name: 'get_coin',
        params: 'symbol: String',
        returnType: 'Object',
        description: '获取指定币种信息，返回包含 name、symbols、is_blacklist 属性的对象',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '币种符号，例如 "BTCUSDT"'
          }
        ],
        returnDescription: '包含 name (String), symbols (Array<Map<String, String>>), is_blacklist (Boolean) 的对象'
      },
      {
        name: 'coin_exists',
        params: 'symbol: String',
        returnType: 'Boolean',
        description: '检查币种是否存在',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '币种符号，例如 "BTCUSDT"'
          }
        ],
        returnDescription: '如果币种存在则返回 true，否则返回 false'
      },
      {
        name: 'extract_coin_keywords',
        params: 'text: String, case_insensitive: Boolean',
        returnType: 'Array',
        description: '从文本中提取币种关键词，可选择是否区分大小写',
        parameters: [
          {
            name: 'text',
            type: 'String',
            description: '要分析的文本内容'
          },
          {
            name: 'case_insensitive',
            type: 'Boolean',
            description: '是否区分大小写，true 表示不区分大小写'
          }
        ],
        returnDescription: '包含 keyword (String), position (Int), coins (Array<String>) 的数组'
      }
    ]
  },
  {
    id: 'price',
    name: '价格相关函数',
    functions: [
      {
        name: 'get_binance_spot_price',
        params: 'symbol: String',
        returnType: 'Float',
        description: '获取Binance指定币种的现货价格',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '币种符号，例如 "BTCUSDT"'
          }
        ],
        returnDescription: '币种的现货价格，如果不存在则返回 0.0'
      },
      {
        name: 'get_binance_futures_price',
        params: 'symbol: String',
        returnType: 'Float',
        description: '获取Binance指定币种的合约价格',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '币种符号，例如 "BTCUSDT"'
          }
        ],
        returnDescription: '币种的合约价格，如果不存在则返回 0.0'
      },
      {
        name: 'get_bybit_futures_price',
        params: 'symbol: String',
        returnType: 'Float',
        description: '获取指定币种的Bybit合约价格',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '币种符号，例如 "BTCUSDT"'
          }
        ],
        returnDescription: '币种的Bybit合约价格，如果不存在则返回 0.0'
      }
    ]
  },
  {
    id: 'marketcap',
    name: '市值相关函数',
    functions: [
      {
        name: 'get_market_cap',
        params: 'symbol: String',
        returnType: 'String',
        description: '获取指定币种的市值',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '币种符号，例如 "BTC"'
          }
        ],
        returnDescription: '币种的市值，如果不存在则返回 ""'
      },
      {
        name: 'get_volume',
        params: 'symbol: String',
        returnType: 'Float',
        description: '获取指定币种的24小时成交量',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '币种符号，例如 "BTC"'
          }
        ],
        returnDescription: '币种的24小时成交量，如果不存在则返回 0.0'
      },
      {
        name: 'get_bn_oi_usd',
        params: 'symbol: String',
        returnType: 'Float',
        description: '获取指定币种在Binance OI上的USDT持仓',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '币种符号，例如 "BTC"'
          }
        ],
        returnDescription: '币种在Binance OI上的USDT持仓，如果不存在则返回 0.0'
      },
      {
        name: 'format_market_cap',
        params: 'market_cap: Float',
        returnType: 'String',
        description: '格式化市值数字',
        parameters: [
          {
            name: 'market_cap',
            type: 'Float',
            description: '要格式化的市值数字'
          }
        ],
        returnDescription: '格式化后的市值字符串，例如 "1.2B"、"450M" 等'
      }
    ]
  },
  {
    id: 'text',
    name: '文本处理函数',
    functions: [
      {
        name: 'contains_word',
        params: 'text: String, word: String',
        returnType: 'Boolean',
        description: '检查文本是否包含指定词（带边界检查）',
        parameters: [
          {
            name: 'text',
            type: 'String',
            description: '要检查的文本内容'
          },
          {
            name: 'word',
            type: 'String',
            description: '要查找的单词'
          }
        ],
        returnDescription: '如果文本包含指定单词（作为独立单词）则返回 true，否则返回 false'
      },
      {
        name: 'contains_text',
        params: 'text: String, substring: String',
        returnType: 'Boolean',
        description: '检查文本是否包含子字符串（不检查边界）',
        parameters: [
          {
            name: 'text',
            type: 'String',
            description: '要检查的文本内容'
          },
          {
            name: 'substring',
            type: 'String',
            description: '要查找的子字符串'
          }
        ],
        returnDescription: '如果文本包含指定子字符串则返回 true，否则返回 false'
      },
      {
        name: 'find_all_words',
        params: 'text: String, word: String',
        returnType: 'Array',
        description: '查找文本中所有匹配词的位置',
        parameters: [
          {
            name: 'text',
            type: 'String',
            description: '要检查的文本内容'
          },
          {
            name: 'word',
            type: 'String',
            description: '要查找的单词'
          }
        ],
        returnDescription: '包含所有匹配位置的数组，每个元素包含 start 和 end 属性'
      }
    ]
  },
  {
    id: 'regex',
    name: '正则表达式函数',
    functions: [
      {
        name: 'regex_match',
        params: 'text: String, pattern: String',
        returnType: 'Boolean',
        description: '检查文本是否匹配正则表达式',
        parameters: [
          {
            name: 'text',
            type: 'String',
            description: '要检查的文本内容'
          },
          {
            name: 'pattern',
            type: 'String',
            description: '正则表达式模式'
          }
        ],
        returnDescription: '如果文本匹配正则表达式则返回 true，否则返回 false'
      },
      {
        name: 'regex_find',
        params: 'text: String, pattern: String',
        returnType: 'Object',
        description: '查找第一个匹配的正则表达式',
        parameters: [
          {
            name: 'text',
            type: 'String',
            description: '要检查的文本内容'
          },
          {
            name: 'pattern',
            type: 'String',
            description: '正则表达式模式'
          }
        ],
        returnDescription: '包含 text (String), start (Int), end (Int) 的对象，如果没有匹配则返回空对象'
      },
      {
        name: 'regex_find_all',
        params: 'text: String, pattern: String',
        returnType: 'Array',
        description: '查找所有匹配的正则表达式',
        parameters: [
          {
            name: 'text',
            type: 'String',
            description: '要检查的文本内容'
          },
          {
            name: 'pattern',
            type: 'String',
            description: '正则表达式模式'
          }
        ],
        returnDescription: '包含多个匹配对象的数组，每个对象包含 text (String), start (Int), end (Int)'
      },
      {
        name: 'regex_replace',
        params: 'text: String, pattern: String, replacement: String',
        returnType: 'String',
        description: '替换匹配的正则表达式',
        parameters: [
          {
            name: 'text',
            type: 'String',
            description: '要处理的文本内容'
          },
          {
            name: 'pattern',
            type: 'String',
            description: '正则表达式模式'
          },
          {
            name: 'replacement',
            type: 'String',
            description: '替换的内容'
          }
        ],
        returnDescription: '替换后的文本'
      },
      {
        name: 'regex_captures',
        params: 'text: String, pattern: String',
        returnType: 'Array',
        description: '获取正则表达式的捕获组',
        parameters: [
          {
            name: 'text',
            type: 'String',
            description: '要处理的文本内容'
          },
          {
            name: 'pattern',
            type: 'String',
            description: '正则表达式模式，包含捕获组'
          }
        ],
        returnDescription: '包含所有捕获组的数组，第一个元素是完整匹配，后续元素是各个捕获组'
      }
    ]
  },
  {
    id: 'time',
    name: '时间相关函数',
    functions: [
      {
        name: 'timestamp',
        params: '',
        returnType: 'Int',
        description: '获取当前Unix时间戳（秒）',
        parameters: [],
        returnDescription: '当前的Unix时间戳（秒）'
      },
      {
        name: 'timestamp_ms',
        params: '',
        returnType: 'Int',
        description: '获取当前Unix时间戳（毫秒）',
        parameters: [],
        returnDescription: '当前的Unix时间戳（毫秒）'
      },
      {
        name: 'datetime',
        params: '',
        returnType: 'String',
        description: '获取当前日期时间字符串（ISO 8601格式）',
        parameters: [],
        returnDescription: '当前的ISO 8601格式日期时间字符串'
      },
      {
        name: 'format_timestamp',
        params: 'timestamp: Int, format: String',
        returnType: 'String',
        description: '格式化时间戳为字符串',
        parameters: [
          {
            name: 'timestamp',
            type: 'Int',
            description: 'Unix时间戳（秒）'
          },
          {
            name: 'format',
            type: 'String',
            description: '日期时间格式字符串，例如 "%Y-%m-%d %H:%M:%S"'
          }
        ],
        returnDescription: '格式化后的日期时间字符串'
      },
      {
        name: 'parse_datetime',
        params: 'datetime: String',
        returnType: 'Int',
        description: '解析日期时间字符串为时间戳',
        parameters: [
          {
            name: 'datetime',
            type: 'String',
            description: 'ISO 8601格式的日期时间字符串'
          }
        ],
        returnDescription: 'Unix时间戳（秒），如果解析失败则返回null'
      }
    ]
  },
  {
    id: 'position',
    name: '持仓相关函数',
    functions: [
      {
        name: 'get_binance_futures_position',
        params: 'symbol: String, position_side: String',
        returnType: 'Object | ()',
        description: '获取币安合约持仓信息',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '交易对符号，例如 "BTCUSDT"'
          },
          {
            name: 'position_side',
            type: 'String',
            description: '持仓方向，"LONG" 或 "SHORT"'
          }
        ],
        returnDescription: '返回持仓信息对象，包含symbol、positionSide、positionAmt、entryPrice等字段，如果没有持仓则返回()'
      },
      {
        name: 'get_bybit_futures_position',
        params: 'symbol: String, position_side: String',
        returnType: 'Object | ()',
        description: '获取Bybit合约持仓信息',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '交易对符号，例如 "BTCUSDT"'
          },
          {
            name: 'position_side',
            type: 'String',
            description: '持仓方向，"LONG" 或 "SHORT"'
          }
        ],
        returnDescription: '返回持仓信息对象，包含symbol、positionSide、positionAmt、entryPrice等字段，如果没有持仓则返回()'
      },
      {
        name: 'get_position_amount',
        params: 'symbol: String, position_side: String',
        returnType: 'Object',
        description: '获取合约持仓数量信息',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '交易对符号，例如 "BTCUSDT"'
          },
          {
            name: 'position_side',
            type: 'String',
            description: '持仓方向，"LONG" 或 "SHORT"'
          }
        ],
        returnDescription: '返回包含各交易所持仓量的对象，包含binance、bybit字段，表示各交易所持仓量'
      },
    ]
  },
  {
    id: 'ai',
    name: 'AI相关函数',
    functions: [
      {
        name: 'call_ai',
        params: 'message: String, api_key: String, base_url: String, model: String, temperature: Float, max_tokens: Int, prompt: String',
        returnType: 'String',
        description: '调用AI接口',
        parameters: [
          {
            name: 'message',
            type: 'String',
            description: '发送给AI的消息内容'
          },
          {
            name: 'api_key',
            type: 'String',
            description: 'API密钥'
          },
          {
            name: 'base_url',
            type: 'String',
            description: 'API基础URL'
          },
          {
            name: 'model',
            type: 'String',
            description: '使用的AI模型名称'
          },
          {
            name: 'temperature',
            type: 'Float',
            description: '温度参数，控制输出的随机性，范围0.0-1.0'
          },
          {
            name: 'max_tokens',
            type: 'Int',
            description: '生成的最大令牌数'
          },
          {
            name: 'prompt',
            type: 'String',
            description: '系统提示词'
          }
        ],
        returnDescription: 'AI生成的响应文本'
      },
    ]
  },
  {
    id: 'trading',
    name: '交易相关函数',
    functions: [
      {
        name: 'unlock_trading',
        params: 'symbol: String, exchange: String',
        description: '解锁交易',
        parameters: [
          {
            name: 'symbol',
            type: 'String',
            description: '交易币种符号, 例如BTCUSDT'
          },
          {
            name: 'exchange',
            type: 'String',
            description: '交易所名称, 例如binance, binance-futures或者bybit-perps,传"all"代表全部解锁'
          }
        ],
      },
      {
        name: 'unlock_trading_batch',
        params: 'symbols: Array<String>, exchange: String',
        description: '解锁交易',
        parameters: [
          {
            name: 'symbols',
            type: 'Array<String>',
            description: '交易币种符号数组, 例如["BTCUSDT", "ETHUSDT"]'
          },
          {
            name: 'exchange',
            type: 'String',
            description: '交易所名称, 例如binance, binance-futures或者bybit-perps,传"all"代表全部解锁'
          }
        ],
      },
      {
        name: 'close_futures_positions',
        params: 'symbols: Array<String>, side: String, retry_count: Int, retry_interval: Int',
        description: '关闭合约仓位',
        returnType: 'Boolean',
        returnDescription: '是否成功关闭仓位',
        parameters: [
          {
            name: 'symbols',
            type: 'Array<String>',
            description: '交易币种符号数组'
          },
          {
            name: 'side',
            type: 'String',
            description: '交易方向，"long" 或 "short"'
          },
          {
            name: 'retry_count',
            type: 'Int',
            description: '尝试次数，1表示不重试'
          },
          {
            name: 'retry_interval',
            type: 'Int',
            description: '尝试间隔（毫秒）'
          },
        ],
      },
      {
        name: 'send_trading_command',
        params: 'symbols: Array<String>, side: String, bn_spot_position_size: Float, bn_futures_position_size: Float, bybit_futures_position_size: Float, percentage_take_profit: Float, time_take_profit_seconds: Int, trailing_take_profit_rate: Float, order_retry_count: Int, order_retry_interval: Int, order_retry_seconds: Int, futures_stop_loss_percentage: Float, binance_priority: Boolean, time_filter: Int',
        returnType: 'Boolean',
        description: '发送交易命令，返回布尔值表示是否成功',
        parameters: [
          {
            name: 'symbols',
            type: 'Array<String>',
            description: '交易币种符号数组'
          },
          {
            name: 'side',
            type: 'String',
            description: '交易方向，"long" 或 "short"'
          },
          {
            name: 'bn_spot_position_size',
            type: 'Float',
            description: '币安现货仓位大小'
          },
          {
            name: 'bn_futures_position_size',
            type: 'Float',
            description: '币安合约仓位大小'
          },
          {
            name: 'bybit_futures_position_size',
            type: 'Float',
            description: 'bybit合约仓位大小'
          },
          {
            name: 'percentage_take_profit',
            type: 'Float',
            description: '百分比止盈率, 例如2.0表示价格波动2%止盈'
          },
          {
            name: 'time_take_profit_seconds',
            type: 'Int',
            description: '时间止盈,单位秒'
          },
          {
            name: 'trailing_take_profit_rate',
            type: 'Float',
            description: '追踪止盈比率0.1~5.0'
          },
          {
            name: 'order_retry_count',
            type: 'Int',
            description: '订单尝试次数'
          },
          {
            name: 'order_retry_interval',
            type: 'Int',
            description: '订单尝试间隔（毫秒）'
          },
          {
            name: 'order_retry_seconds',
            type: 'Int',
            description: '订单超期时间（秒）'
          },
          {
            name: 'futures_stop_loss_percentage',
            type: 'Float',
            description: '合约止损率,例如0.2表示20%止损'
          },
          {
            name: 'binance_priority',
            type: 'Boolean',
            description: '是否优先在Binance买'
          },
          {
            name: 'time_filter',
            type: 'Int',
            description: '用于限制交易命令只在每秒的前 "time_filter" 毫秒内触发,不需要时传0'
          }
        ],
        returnDescription: '交易命令是否成功发送'
      },
      {
        name: 'send_trading_command_full',
        params: 'symbols: Array<String>, side: String, news_id: String, news_title: String, news_source: String, bn_spot_position_size: Float, bn_futures_position_size: Float, bybit_futures_position_size: Float, percentage_take_profit: Float, time_take_profit_seconds: Int, trailing_take_profit_rate: Float, order_retry_count: Int, order_retry_interval: Int, order_retry_seconds: Int, futures_stop_loss_percentage: Float, binance_priority: Boolean, time_filter: Int',
        returnType: 'Boolean',
        description: '发送完整交易命令，包含新闻ID,新闻标题,新闻来源(下单成功后会显示在持仓列表里面)，返回布尔值表示是否成功（推荐使用这个）',
        parameters: [
          {
            name: 'symbols',
            type: 'Array<String>',
            description: '交易币种符号数组'
          },
          {
            name: 'side',
            type: 'String',
            description: '交易方向，"long" 或 "short"'
          },
          {
            name: 'news_id',
            type: 'String',
            description: '新闻ID'
          },
          {
            name: 'news_title',
            type: 'String',
            description: '新闻标题'
          },
          {
            name: 'news_source',
            type: 'String',
            description: '新闻来源'
          },
          {
            name: 'bn_spot_position_size',
            type: 'Float',
            description: '币安现货仓位大小'
          },
          {
            name: 'bn_futures_position_size',
            type: 'Float',
            description: '币安合约仓位大小'
          },
          {
            name: 'bybit_futures_position_size',
            type: 'Float',
            description: 'bybit合约仓位大小'
          },
          {
            name: 'percentage_take_profit',
            type: 'Float',
            description: '百分比止盈率，例如2.0表示价格波动2%止盈，不需要时传0.0'
          },
          {
            name: 'time_take_profit_seconds',
            type: 'Int',
            description: '时间止盈秒数,不需要时传0'
          },
          {
            name: 'trailing_take_profit_rate',
            type: 'Float',
            description: '追踪止盈比率,不需要时传0.0'
          },
          {
            name: 'order_retry_count',
            type: 'Int',
            description: '订单尝试次数'
          },
          {
            name: 'order_retry_interval',
            type: 'Int',
            description: '订单尝试间隔（毫秒）'
          },
          {
            name: 'order_retry_seconds',
            type: 'Int',
            description: '订单超期时间（秒）'
          },
          {
            name: 'futures_stop_loss_percentage',
            type: 'Float',
            description: '合约止损率'
          },
          {
            name: 'binance_priority',
            type: 'Boolean',
            description: '是否优先在Binance买'
          },
          {
            name: 'time_filter',
            type: 'Int',
            description: '用于限制交易命令只在每秒的前 "time_filter" 毫秒内触发,不需要时传0'
          }
        ],
        returnDescription: '交易命令是否成功发送'
      }
    ]
  }
];

// 脚本函数参考组件
const ScriptFunctionReference: React.FC = () => {
  const [copiedStates, setCopiedStates] = useState<Record<string, boolean>>({});
  
  const copyToClipboard = useCallback((text: string, key: string) => {
    navigator.clipboard.writeText(text).then(
      () => {
        // 设置复制成功状态
        setCopiedStates(prev => ({ ...prev, [key]: true }));
        message.success('已复制到剪贴板');
        
        // 2秒后重置状态
        setTimeout(() => {
          setCopiedStates(prev => ({ ...prev, [key]: false }));
        }, 2000);
      },
      () => {
        message.error('复制失败');
      }
    );
  }, []);

  const functionStyles = {
    function: {
      color: '#0066cc',
      fontWeight: 'bold',
    },
    parameter: {
      color: '#e67e22',
    },
    type: {
      color: '#2ecc71',
    },
    returnType: {
      color: '#9b59b6',
    },
    functionContainer: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    },
    copyButton: {
      marginLeft: '8px',
      fontSize: '14px',
      cursor: 'pointer',
    },
  };

  const renderFunctionName = (func) => {
    const key = `${func.name}-${func.params}`;
    const fullFunction = func.returnType 
      ? `${func.name}(${func.params}) -- ${func.returnType}`
      : `${func.name}(${func.params})`;
    
    return (
      <div style={functionStyles.functionContainer}>
        <code>
          <span style={functionStyles.function}>{func.name}</span>
          (
          <span style={functionStyles.parameter}>{func.params}</span>
          )
          {func.returnType && (
            <>
              {" -- "}
              <span style={functionStyles.returnType}>{func.returnType}</span>
            </>
          )}
        </code>
        <Tooltip title={copiedStates[key] ? "已复制" : "复制到剪贴板"}>
          <Button 
            type="text" 
            size="small"
            icon={copiedStates[key] ? <CheckOutlined /> : <CopyOutlined />} 
            onClick={() => copyToClipboard(fullFunction, key)}
            style={functionStyles.copyButton}
          />
        </Tooltip>
      </div>
    );
  };

  const renderParameterName = (param) => {
    const key = `param-${param.name}-${param.type}`;
    const fullParam = `${param.name}: ${param.type}`;
    
    return (
      <div style={functionStyles.functionContainer}>
        <code>
          <span style={functionStyles.parameter}>{param.name}</span>
          {": "}
          <span style={functionStyles.type}>{param.type}</span>
        </code>
        <Tooltip title={copiedStates[key] ? "已复制" : "复制到剪贴板"}>
          <Button 
            type="text" 
            size="small"
            icon={copiedStates[key] ? <CheckOutlined /> : <CopyOutlined />} 
            onClick={() => copyToClipboard(fullParam, key)}
            style={functionStyles.copyButton}
          />
        </Tooltip>
      </div>
    );
  };

  return (
    <Card title="脚本函数参考" style={{ marginTop: 20 }}>
      <div style={{ maxWidth: '800px' }}>
        <strong>可用函数：</strong>
        <br />
        {functionGroups.map(group => (
          <div key={group.id}>
            <strong>{group.name}：</strong>
            <ul>
              {group.functions.map(func => (
                <li key={func.name}>
                  {renderFunctionName(func)}
                  {" - " + func.description}
                  <ul>
                    {func.parameters.map(param => (
                      <li key={param.name}>
                        {renderParameterName(param)}: {param.description}
                      </li>
                    ))}
                    {func.returnDescription && (
                      <li>返回值: {func.returnDescription}</li>
                    )}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  );
};

// 主组件，包含页签
const ScriptExecutor: React.FC = () => {
  const [activeTab, setActiveTab] = useState('strategy');

  const items = [
    {
      key: 'strategy',
      label: (
        <span>
          脚本策略
        </span>
      ),
      children: <ScriptStrategy />
    },
    {
      key: 'executor',
      label: (
        <span>
          脚本执行器
        </span>
      ),
      children: <ScriptExecutorContent />
    },
    {
      key: 'reference',
      label: (
        <span>
          函数参考
        </span>
      ),
      children: <ScriptFunctionReference />
    }
  ];

  return (
    <>
      <Tabs 
        items={items} 
        activeKey={activeTab}
        onChange={setActiveTab}
      />
    </>
  );
};

export default ScriptExecutor;