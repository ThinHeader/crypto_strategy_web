import React, { useState, useEffect } from 'react';
import { Input, Form, Button, Switch, Row, Col, Radio, Select } from 'antd';

interface LocalSettings {
  primaryPosition: number;
  secondaryPosition: number;
  thirdPosition: number;
  fourthPosition: number;
  autoTranslate: boolean;
  stopLossEnabled: boolean;
  darkMode: boolean;
  aiApiKey: string;
  aiBaseUrl: string;
  aiModel: string;
  aiTemperature: number;
  aiMaxTokens: number;
  aiDefaultPrompt: string;
  aiPromptList: { label: string; value: string }[];
  sensitiveWords: string[];
  coinBlacklist: string[];
  targetPercentage: number;
  trailingStopLoss: number;
  takeProfitTime: number;
  futures_stop_loss_percentage: number;
  translationService: 'google' | 'grok';
}

const LocalSettings: React.FC = () => {
  const [form] = Form.useForm();

  useEffect(() => {
    const savedSettings = localStorage.getItem('localSettings');
    if (savedSettings) {
      const parsedSettings = JSON.parse(savedSettings);
      // Ensure array fields are initialized properly
      form.setFieldsValue({
        ...parsedSettings,
        targetPercentage: parsedSettings.targetPercentage || 0.0,
        trailingStopLoss: parsedSettings.trailingStopLoss || 0.0,
        takeProfitTime: parsedSettings.takeProfitTime || 0,
        futures_stop_loss_percentage: parsedSettings.futures_stop_loss_percentage || 0.2,
        aiPromptList: parsedSettings.aiPromptList || [],
        sensitiveWords: parsedSettings.sensitiveWords || []
      });
    }
  }, [form]);

  const handleValuesChange = (_changedValues: any, allValues: LocalSettings) => {
    localStorage.setItem('localSettings', JSON.stringify({
      ...allValues,
      aiPromptList: allValues.aiPromptList || [],
      sensitiveWords: allValues.sensitiveWords || [],
      coinBlacklist: allValues.coinBlacklist || []
    }));
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onValuesChange={handleValuesChange}
      initialValues={{
        primaryPosition: 0,
        secondaryPosition: 0,
        thirdPosition: 0,
        fourthPosition: 0,
        autoTranslate: false,
        stopLossEnabled: false,
        darkMode: false,
        aiApiKey: '',
        aiBaseUrl: 'https://api.x.ai/v1',
        aiModel: 'grok-2-latest',
        aiTemperature: 0.6,
        aiMaxTokens: 2000,
        aiDefaultPrompt: '你是经验最丰富的加密货币新闻交易员,请严格按以下规则处理加密货币新闻：0. 语言预处理：   - 非中文新闻完整翻译为简体中文即可不需要解释   - 保留专业术语(项目/机构/政策名称等)   - 保持数值数据的绝对准确！1. 仅当新闻原文可以百分百会因为这条新闻引起加密货币波动,包含【明确直接因果关系】且【高置信度】影响币价时标记符号 2. 利好触发条件（满足任一条）：   - 重大技术突破/主网上线/协议升级   - 合规通过/ETF获批   - 知名机构战略投资/收购   - 通缩机制激活/大规模代币销毁   - 监管政策明确松绑   - 回购代币/品牌升级更新更名 3. 利空触发条件（满足任一条）：   - 交易所/协议遭黑客攻击且资产损失   - 监管机构立案调查/罚款/下架令   - 核心团队涉嫌违法/创始人被捕   - 审计发现重大漏洞/合约故障   - 宏观经济政策强力收紧 4. 排除条件（满足任一条则返回白点）：   - 含可能/预计/考虑/即将,等推测性不确定性措辞   - 常规生态进展/未验证的市场传闻   - 多空因素同时存在且权重相当   - 影响时间超过72小时的远期事件   - 等其他情况 5. 输出规则：   📈🟢=同时满足利好条件且无排除因素   📉🔴=同时满足利空条件且无排除因素   ⚠️⚪️=其他所有情况请用最严格标准判断.仅输出单个符号+完整翻译中文的译文',
        sensitiveWords: [],
        coinBlacklist: [],
        aiPromptList: [],
        translationService: 'google',
        targetPercentage: 0.0,
        trailingStopLoss: 0.0,
        takeProfitTime: 0,
        futures_stop_loss_percentage: 0.2,
      }}
    >
      <Row gutter={24}>
        <Col span={12}>
          <Form.Item
            label="一级头寸"
            name="primaryPosition"
            rules={[{ required: true, message: '请输入一级头寸' }]}
          >
            <Input type="number" min={0} />
          </Form.Item>
        </Col>
        
        <Col span={12}>
          <Form.Item
            label="二级头寸"
            name="secondaryPosition"
            rules={[{ required: true, message: '请输入二级头寸' }]}
          >
            <Input type="number" min={0} />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={24}>
        <Col span={12}>
          <Form.Item
            label="三级头寸"
            name="thirdPosition"
            rules={[{ required: true, message: '请输入三级头寸' }]}
          >
            <Input type="number" min={0} />
          </Form.Item>
        </Col>
        
        <Col span={12}>
          <Form.Item
            label="四级头寸"
            name="fourthPosition"
            rules={[{ required: true, message: '请输入四级头寸' }]}
          >
            <Input type="number" min={0} />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={24}>
        <Col span={8}>
          <Form.Item
            label="自动翻译"
            name="autoTranslate"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </Col>
        
        <Col span={8}>
          <Form.Item
            label="翻译服务"
            name="translationService"
            rules={[{ required: true, message: '请选择翻译服务' }]}
          >
            <Radio.Group>
              <Radio value="google">Google</Radio>
              <Radio value="grok">AI</Radio>
            </Radio.Group>
          </Form.Item>
        </Col>

        <Col span={8}>
          <Form.Item
            label="启用止损/止盈"
            name="stopLossEnabled"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </Col>

        <Col span={8}>
          <Form.Item
            label="夜间模式"
            name="darkMode"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </Col>
      </Row>
      <Row gutter={24}>
        <Col span={12}>
          <Form.Item
            label="止盈百分比(%)"
            name="targetPercentage"
            rules={[{ required: true, message: '请输入目标百分比，例如：10.0表示10%' }]}
          >
            <Input type="number" min={0} step={0.01} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            label="追踪止损(%)"
            name="trailingStopLoss"
            rules={[{ required: true, message: '请输入追踪止损' }]}
          >
            <Input type="number" min={0} step={0.01} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            label="止盈时间(秒)"
            name="takeProfitTime"
            rules={[{ required: true, message: '请输入止盈时间' }]}
          >
            <Input type="number" min={0} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            label="合约止损百分比"
            name="futures_stop_loss_percentage"
            rules={[{ required: true, message: '请输入合约止损百分比, 0.2表示20%' }]}
          >
            <Input type="number" min={0} step={0.01} />
          </Form.Item>
        </Col>
      </Row>
      <Row gutter={24}>
        <Col span={12}>
          <Form.Item
            label="AI API Key"
            name="aiApiKey"
            rules={[{ required: true, message: '请输入 AI API Key' }]}
          >
            <Input.Password />
          </Form.Item>
        </Col>

        <Col span={12}>
          <Form.Item
            label="AI Base URL"
            name="aiBaseUrl"
            rules={[{ required: true, message: '请输入 AI Base URL' }]}
          >
            <Input />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={24}>
        <Col span={8}>
          <Form.Item
            label="AI 模型"
            name="aiModel"
            rules={[{ required: true, message: '请输入 AI 模型名称' }]}
          >
            <Input />
          </Form.Item>
        </Col>

        <Col span={8}>
          <Form.Item
            label="温度参数"
            name="aiTemperature"
            rules={[{ required: true, message: '请输入温度参数' }]}
          >
            <Input type="number" min={0} max={1} step={0.1} />
          </Form.Item>
        </Col>

        <Col span={8}>
          <Form.Item
            label="最大令牌数"
            name="aiMaxTokens"
            rules={[{ required: true, message: '请输入最大令牌数' }]}
          >
            <Input type="number" min={1} />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item
        label="默认系统提示词"
        name="aiDefaultPrompt"
        rules={[{ required: true, message: '请输入默认系统提示词' }]}
      >
        <Input.TextArea
          rows={4}
          placeholder="输入默认的系统提示词，用于设置 AI 助手的行为和角色"
        />
      </Form.Item>

      <Form.Item
        label="译文敏感词列表"
        name="sensitiveWords"
        rules={[{ required: false }]}
        help="输入敏感词，用逗号分隔或直接输入后回车，这些词在翻译和分析时会被特殊处理"
      >
        <Select
          mode="tags"
          style={{ width: '100%' }}
          placeholder="输入敏感词，回车或逗号分隔"
          tokenSeparators={[',']}
        />
      </Form.Item>

      <Form.Item
        label="币种黑名单"
        name="coinBlacklist"
        rules={[{ required: false }]}
        help="输入不想交易的币种代码，用逗号分隔或直接输入后回车，这些币种将被过滤不参与交易"
      >
        <Select
          mode="tags"
          style={{ width: '100%' }}
          placeholder="输入币种代码，如 DOGEUSDT, SHIBUSDT，回车或逗号分隔"
          tokenSeparators={[',']}
        />
      </Form.Item>
    </Form>
  );
};

export default LocalSettings;
