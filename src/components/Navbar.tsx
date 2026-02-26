import React from 'react';
import { Menu } from 'antd';
import { Link, useLocation } from 'react-router-dom';
import { 
  DashboardOutlined, 
  LineChartOutlined, 
  BarChartOutlined, 
  WalletOutlined, 
  TagsOutlined,
  OrderedListOutlined,
  SettingOutlined,
  CodeOutlined
} from '@ant-design/icons';

export const Navbar: React.FC = () => {
  const location = useLocation();

  const items = [
    {
      key: '/coins',
      icon: <WalletOutlined />,
      label: <Link to="/coins">币种管理</Link>,
    },
    {
      key: '/keywords',
      icon: <TagsOutlined />,
      label: <Link to="/keywords">关键词管理</Link>,
    },
    {
      key: '/script',
      icon: <CodeOutlined />,
      label: <Link to="/script">脚本策略</Link>,
    },
    {
      key: '/market',
      icon: <BarChartOutlined />,
      label: <Link to="/market">市场行情</Link>,
    },
    {
      key: '/orders',
      icon: <OrderedListOutlined />,
      label: <Link to="/orders">订单/持仓</Link>,
    },
    {
      key: '/settings',
      icon: <SettingOutlined />,
      label: <Link to="/settings">配置管理</Link>,
    },
  ];

  return (
    <Menu
      mode="inline"
      selectedKeys={[location.pathname]}
      items={items}
      style={{ 
        borderRight: 0,
        background: '#141414'
      }}
      theme="dark"
    />
  );
};