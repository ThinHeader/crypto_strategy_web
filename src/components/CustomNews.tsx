import React, { useState } from 'react';
import { Input, Button, Card, Typography, message, Select } from 'antd';
import { eventBus } from "../services/eventBus";

const { TextArea } = Input;
const { Title } = Typography;

const NewsTest: React.FC = () => {
  const defaultJson = {
    "_id": "test123",
    "noticeId": "9930afe919",
    "custom_label": "豆汁儿~",
    "custom_color": "#F0B90B",
    "receivedAt": "2025-01-03T03:18:02.220Z",
    "createdAt": "2025-01-03T03:17:58.000Z",
    "source": "bithumb",
    "sourceName": "COINTELEGRAPH",
    "title": "ETH investors pull $331M from BlackRock IBIT ETF in record outflow",
    "url": "",
    "time": 1735874282220,
    "suggestions": [
      {
        "found": [
          "BITCOIN"
        ],
        "coin": "BTC",
        "symbols": [
          {
            "exchange": "binance-futures",
            "symbol": "BTCUSDT"
          },
          {
            "exchange": "binance",
            "symbol": "BTCUSDT"
          }
        ]
      }
    ]
  };

  const [jsonInput, setJsonInput] = useState<string>(JSON.stringify(defaultJson, null, 2));
  const [selectedFrom, setSelectedFrom] = useState<string>('phoenix');

  const fromOptions = [
    { label: 'Tree', value: 'tree' },
    { label: 'Phoenix', value: 'phoenix' },
    { label: 'Tree Tokyo', value: 'tree_tokyo' },
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    try {
      const parsed = JSON.parse(e.target.value);
      setJsonInput(JSON.stringify(parsed, null, 2));
    } catch (error) {
      setJsonInput(e.target.value);
    }
  };

  const handleSubmit = () => {
    try {
      const parsedData = JSON.parse(jsonInput);
      const finalData = {
        ...parsedData,
        msg_type: 'custom_news',
        from: selectedFrom,
      };
      eventBus.emit('customNews', finalData);
      message.success('数据发送成功！');
    } catch (error) {
      message.error('请输入有效的 JSON 格式');
    }
  };

  return (
    <Card>
      <Title level={4}>新闻测试</Title>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Select
          value={selectedFrom}
          onChange={setSelectedFrom}
          options={fromOptions}
          style={{ width: '200px' }}
        />
        <TextArea
          value={jsonInput}
          onChange={handleInputChange}
          placeholder="请输入 JSON 格式的内容"
          autoSize={{ minRows: 10, maxRows: 20 }}
        />
        <Button
          type="primary"
          onClick={handleSubmit}
          style={{ alignSelf: 'flex-end', width: '120px' }}
        >
          发送
        </Button>
      </div>
    </Card>
  );
};

export default NewsTest;
