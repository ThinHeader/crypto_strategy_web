import React, { useState } from 'react';
import { Button, Card, Input, Typography, message, Spin, Popover } from 'antd';
import { CodeOutlined, QuestionCircleOutlined } from '@ant-design/icons';
// 导入 scriptApi
import { scriptApi } from '../services/scriptApi';

const { TextArea } = Input;
const { Title, Text } = Typography;

// 脚本执行器组件
const ScriptExecutorContent: React.FC = () => {
  const [script, setScript] = useState<string>(`
// 获取币种市值（单位：百万）
fn get_market_cap_in_million(symbol) {
    let clean_symbol = symbol;
    clean_symbol.replace("USDT", "");
    clean_symbol.replace("10000000", "");
    clean_symbol.replace("1000000", "");
    clean_symbol.replace("100000", "");
    clean_symbol.replace("10000", "");
    clean_symbol.replace("1000", "");
    clean_symbol.replace("100", "");
    clean_symbol.replace("10", "");

    let market_cap = get_market_cap(clean_symbol);
    if market_cap == "" {
        return 0.0;
    }
    if "B" in market_cap {
        market_cap.replace("B", "");
        market_cap = parse_float(market_cap) * 1000.0;
        return market_cap;
    } else {
        market_cap.replace("M", "");
        return parse_float(market_cap);
    }
}
log("获取币种市值：：：："+get_market_cap_in_million("BTCUSDT"));  // 获取币种市值：：：：2220440.0
// 币种提取
log("币种提取示例::::" + extract_coin_keywords("BTC ETH DOGE and haha hehe", false));  // 币种提取示例::::[#{"coins": ["BTCUSDT"], "keyword": "BTC", "position": 0}, #{"coins": ["ETHUSDT"], "keyword": "ETH", "position": 4}, #{"coins": ["DOGEUSDT"], "keyword": "DOGE", "position": 8}]
// 获取BTC信息并打印
let btc = get_coin("BTCUSDT");
log(btc);  // #{"is_blacklist": false, "name": "BTC", "symbols": [#{"exchange": "bybit-perps", "symbol": "BTCUSDT"}, #{"exchange": "binance", "symbol": "BTCUSDT"}, #{"exchange": "bybit", "symbol": "BTCUSDT"}, #{"exchange": "binance-futures", "symbol": "BTCUSDT"}]}

log("获取bybit合约价格::::" + get_bybit_futures_price("BTCUSDT"));  // 获取bybit合约价格::::17455.0

// AI 基本调用方式
let response = call_ai(
    "Twitter (Wu Blockchain (@WuBlockchain)): The SEC has officially ended its lawsuit against Ripple. Commissioners Hester Peirce and Paul Atkins said the agency will now shift focus to drafting a clear crypto regulatory framework that supports innovation and investor protection. The case had alleged Ripple raised $1.3…", 
    "xai-key", 
    "https://api.x.ai/v1",
    "grok-2-latest", 
    0.6, 
    2000, 
    "你是经验最丰富的加密货币新闻交易员,请严格按以下规则处理加密货币新闻：0. 语言预处理：   - 非中文新闻完整翻译为简体中文即可不需要解释   - 保留专业术语(项目/机构/政策名称等)   - 保持数值数据的绝对准确！1. 仅当新闻原文可以百分百会因为这条新闻引起加密货币波动,包含【明确直接因果关系】且【高置信度】影响币价时标记符号 2. 利好触发条件（满足任一条）：   - 重大技术突破/主网上线/协议升级   - 合规通过/ETF获批   - 知名机构战略投资/收购   - 通缩机制激活/大规模代币销毁   - 监管政策明确松绑   - 回购代币/品牌升级更新更名 3. 利空触发条件（满足任一条）：   - 交易所/协议遭黑客攻击且资产损失   - 监管机构立案调查/罚款/下架令   - 核心团队涉嫌违法/founder被捕   - 审计发现重大漏洞/合约故障   - 宏观经济政策强力收紧 4. 排除条件（满足任一条则返回白点）：   - 含可能/预计/考虑/即将,等推测性不确定性的措辞   - 常规生态进展/未验证的市场传闻   - 多空因素同时存在且权重相当   - 影响时间超过72小时的远期事件   - 等其他情况 5. 输出规则：   📈🟢=同时满足利好条件且无排除因素   📉🔴=同时满足利空条件且无排除因素   ⚠️⚪️=其他所有情况请用最严格标准判断.仅输出单个符号+完整翻译中文的译文"
);
log("调用AI::::" + response);  // 调用AI::::⚠️⚪️SEC已正式结束对Ripple的诉讼。委员Hester Peirce和Paul Atkins表示，该机构现在将转向制定一个明确的加密货币监管框架，以支持创新和投资者保护。此案曾指控Ripple筹集了1.3亿美元……
// 获取BTC价格
let btc_price = get_binance_spot_price("BTCUSDT");
log("获取Binance现货价格 BTC价格: " + btc_price);  // 获取Binance现货价格 BTC价格: 111507.86

// 获取BTC市值
let btc_market_cap = get_market_cap("BTC");
log("获取市值 BTC市值: " + btc_market_cap);  // 获取市值 BTC市值: 2220.44B

// 文本处理示例
let text = "比特币(BTC)和以太坊(ETH)是主流加密货币";
log("单词包含 BTC:::::" + contains_word(text, "BTC")); // true - 检查边界 
log("文本包含 ETH:::::"+contains_text(text, "ETH")); // true - 简单包含
let matches = find_all_words(text, "BTC");
log("文本包含 BTC 所有:::::" + matches);  // 文本包含 BTC 所有:::::[#{"position": 10, "text": "BTC"}]


// 正则表达式示例
let regex_text = "BTC价格: 50000, ETH价格: 3000";
log("正则表达式 检查是否包含数字:::::" + regex_match(regex_text, "\\\\d+")); // 正则表达式 检查是否包含数字:::::true

let price = regex_find(regex_text, "BTC价格: (\\\\d+)");
log("正则表达式 提取数字:::::" + price); // 正则表达式 提取数字:::::#{"end": 16, "start": 0, "text": "BTC价格: 50000"}

let all_prices = regex_find_all(regex_text, "\\\\d+");
log("正则表达式 提取所有数字:::::" + all_prices); // 正则表达式 提取所有数字:::::[#{"end": 16, "start": 11, "text": "50000"}, #{"end": 33, "start": 29, "text": "3000"}]

let replaced = regex_replace(regex_text, "\\\\d+", "XXX");
log("正则表达式 替换所有数字为XXX:::::" + replaced); // 正则表达式 替换所有数字为XXX:::::BTC价格: XXX, ETH价格: XXX

let captures = regex_captures(regex_text, "BTC价格: (\\\\d+)");
log("正则表达式 提取捕获组:::::" + captures); // 正则表达式 提取捕获组:::::["BTC价格: 50000", "50000"]
`);
  const [variables, setVariables] = useState<string>(`{
  "news_title": "示例新闻标题",
  "news_id": "news12345",
  "news_source": "示例来源",
  "time": ${Date.now()},
  "from": "tree"
}`);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const executeScript = async () => {
    setLoading(true);
    setError(null);
    try {
      let parsedVariables = {};
      try {
        parsedVariables = JSON.parse(variables);
      } catch (e) {
        message.error('变量格式错误，请输入有效的JSON');
        setLoading(false);
        return;
      }

      // 替换为使用 scriptApi
      const response = await scriptApi.execute({
        script,
        variables: parsedVariables
      });

      setResult(response.data);
      if (response.data.success) {
        message.success('脚本执行成功');
      } else {
        setError(response.data.error || '未知错误');
        message.error('脚本执行失败');
      }
    } catch (err: any) {
      setError(err.message || '请求失败');
      message.error('请求失败: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <Text type="secondary">
          在这里可以执行Rhai脚本，与系统交互并获取结果。脚本可以访问币种、价格、市值信息，以及使用文本处理和正则表达式功能。
          请查看"函数参考"页签获取可用函数的详细信息。
        </Text>
      </div>

      <Card title="脚本编辑器" style={{ marginTop: 20 }}>
        <TextArea
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder="输入Rhai脚本..."
          autoSize={{ minRows: 10, maxRows: 30 }}
          style={{ fontFamily: 'monospace', whiteSpace: 'nowrap',  // 禁止自动换行
              overflowX: 'auto' }}
        />

        <div style={{ marginTop: 16 }}>
          <Title level={5}>变量 (JSON格式)</Title>
          <TextArea
            value={variables}
            onChange={(e) => setVariables(e.target.value)}
            placeholder='{"text": "示例文本", "number": 123}'
            autoSize={{ minRows: 2, maxRows: 5 }}
            style={{ fontFamily: 'monospace' }}
          />
        </div>

        <div style={{ marginTop: 16, textAlign: 'right' }}>
          <Button
            type="primary"
            onClick={executeScript}
            loading={loading}
            icon={<CodeOutlined />}
          >
            执行脚本
          </Button>
        </div>
      </Card>

      {(result || error) && (
        <Card title="执行结果" style={{ marginTop: 20 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <Spin size="large" />
              <div style={{ marginTop: 16 }}>正在执行脚本...</div>
            </div>
          ) : (
            <>
              {error && (
                <div style={{ color: 'red', marginBottom: 16 }}>
                  <Text strong>错误:</Text> {error}
                </div>
              )}
              {result && (
                <>
                  <div style={{ marginBottom: 16 }}>
                    <Text strong>状态:</Text>{' '}
                    <Text type={result.success ? 'success' : 'danger'}>
                      {result.success ? '成功' : '失败'}
                    </Text>
                  </div>
                  <div>
                    <Text strong>结果:</Text>
                    <pre
                      style={{
                        backgroundColor: '#f5f5f5',
                        padding: 16,
                        borderRadius: 4,
                        overflow: 'auto',
                        maxHeight: 400,
                      }}
                    >
                      {JSON.stringify(result.result, null, 2)}
                    </pre>
                  </div>
                </>
              )}
            </>
          )}
        </Card>
      )}
    </div>
  );
};

export default ScriptExecutorContent;