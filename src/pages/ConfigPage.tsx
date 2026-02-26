import React, { useEffect } from 'react';
import { Form, Input, Switch, InputNumber, Button, message, Card, Typography, Spin, Row, Col } from 'antd';
import { useConfigStore } from '../store/configStore';
import './ConfigPage.css';

const { Title, Text } = Typography;

const validateConfig = (values: any) => {
  const errors: any = {};
  
  if (values.stop_loss_percentage < 0 || values.stop_loss_percentage > 1) {
    errors.stop_loss_percentage = '止损比例必须在0-1之间';
  }
  
  if (values.default_position_size <= 0) {
    errors.default_position_size = '默认仓位必须大于0';
  }
  
  return errors;
};

export const ConfigPage: React.FC = () => {
  const { config, loading, updateConfig, getConfig } = useConfigStore();
  const [form] = Form.useForm();

  useEffect(() => {
    getConfig();
    console.log('Fetching config...');
  }, [getConfig]);

  useEffect(() => {
    if (config) {
      console.log('Config received in ConfigPage:', config);
      form.resetFields();
      form.setFieldsValue({
        spot_switch: config.spot_switch,
        futures_switch: config.futures_switch,
        bybit_switch: config.bybit_switch,
        single_position_switch: config.single_position_switch,
        stop_loss_percentage: config.stop_loss_percentage,
        default_position_size: config.default_position_size,
        default_futures_position_size: config.default_futures_position_size,
        futures_leverage: config.futures_leverage,
        lock_interval: config.lock_interval,
        map_keyword_switch: config.map_keyword_switch,
        spot_slippage: config.spot_slippage,
        futures_slippage: config.futures_slippage,
        order_retry_count: config.order_retry_count,
        order_retry_interval: config.order_retry_interval,
        order_retry_seconds: config.order_retry_seconds,
      });
      console.log('Form values set:', form.getFieldsValue());
    }
  }, [config, form]);

  const onFinish = async (values: any) => {
    try {
      await updateConfig(values);
      message.success('配置更新成功');
    } catch (error) {
      message.error('配置更新失败');
    }
  };

  return (
    <div className="config-container">
      {loading ? (
        <div style={{ textAlign: 'center', padding: '24px' }}>
          <Spin size="large" />
          <Text style={{ display: 'block', marginTop: 16 }}>加载配置中...</Text>
        </div>
      ) : (
        <>
          <Title level={2} style={{ marginBottom: 24 }}>交易配置</Title>
          <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>
            在这里配置您的交易参数，请谨慎修改这些设置，它们会直接影响到您的交易。
          </Text>

          <Card>
            <Form
              form={form}
              layout="vertical"
              initialValues={config || {}}
              onFinish={onFinish}
            >
              <Row gutter={24}>
                {/* 开关类配置项 */}
                <Col span={8}>
                  <Form.Item 
                    label="现货交易" 
                    name="spot_switch"
                    extra="启用后将允许系统进行现货交易"
                  >
                    <Switch />
                  </Form.Item>
                </Col>
                
                <Col span={8}>
                  <Form.Item 
                    label="现货/合约单持仓模式" 
                    name="single_position_switch"
                    valuePropName="checked"
                    extra="启用后同一币种只允许一个持仓"
                  >
                    <Switch />
                  </Form.Item>
                </Col>

                <Col span={8}>
                  <Form.Item 
                    label="Binance合约交易" 
                    name="futures_switch"
                    extra="启用后将允许系统进行合约交易"
                  >
                    <Switch />
                  </Form.Item>
                </Col>
                
                <Col span={8}>
                  <Form.Item 
                    label="Bybit合约交易" 
                    name="bybit_switch"
                    extra="启用后将允许系统进行Bybit合约交易"
                  >
                    <Switch />
                  </Form.Item>
                </Col>

                <Col span={8}>
                  <Form.Item
                    label="映射关键词开关"
                    name="map_keyword_switch"
                    valuePropName="checked"
                    extra="启用后将使用关键词映射"
                  >
                    <Switch />
                  </Form.Item>
                </Col>
              </Row>
              
              <Row gutter={24}>
                {/* 数值类配置项 */}
                <Col span={12}>
                  <Form.Item 
                    label="现货止损百分比" 
                    name="stop_loss_percentage"
                    rules={[
                      { required: true },
                      { type: 'number', min: 0, max: 1 }
                    ]}
                    extra="设置触发止损的价格跌幅百分比 (0.1=10%)"
                  >
                    <InputNumber min={0} max={1} step={0.01} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                
                <Col span={12}>
                  <Form.Item 
                    label="现货拆单仓位大小" 
                    name="default_position_size"
                    rules={[
                      { required: true },
                      { type: 'number', min: 0 }
                    ]}
                    extra="设置默认的现货交易仓位大小（USDT）"
                  >
                    <InputNumber min={0} step={1} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item 
                    label="合约拆单仓位大小" 
                    name="default_futures_position_size"
                    rules={[
                      { required: true },
                      { type: 'number', min: 0 }
                    ]}
                    extra="设置默认的合约交易仓位大小（USDT）"
                  >
                    <InputNumber min={0} step={1} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item 
                    label="合约杠杆倍数" 
                    name="futures_leverage"
                    rules={[
                      { required: true },
                      { type: 'number', min: 1, max: 125 }
                    ]}
                    extra="设置合约交易的杠杆倍数 (1-125)"
                  >
                    <InputNumber min={1} max={125} step={1} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                
                <Col span={12}>
                  <Form.Item
                    label="币种交易锁定期"
                    name="lock_interval"
                    rules={[
                      { required: true },
                      { type: 'number', min: 1 }
                    ]}
                    extra="设置币种交易锁定期（分钟）"
                  >
                    <InputNumber min={1} step={1} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                
                <Col span={12}>
                  <Form.Item 
                    label="下单重试次数" 
                    name="order_retry_count"
                    rules={[
                      { required: true },
                      { type: 'number', min: 0 }
                    ]}
                    extra="下单失败后的重试次数"
                  >
                    <InputNumber min={0} step={1} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                
                <Col span={12}>
                  <Form.Item 
                    label="下单重试间隔(毫秒)" 
                    name="order_retry_interval"
                    rules={[
                      { required: true },
                      { type: 'number', min: 100 }
                    ]}
                    extra="下单重试的时间间隔(毫秒)"
                  >
                    <InputNumber min={100} step={100} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                
                <Col span={12}>
                  <Form.Item 
                    label="下单重试持续时间(秒)" 
                    name="order_retry_seconds"
                    rules={[
                      { required: true },
                      { type: 'number', min: 1 }
                    ]}
                    extra="下单重试的持续时间(秒)"
                  >
                    <InputNumber min={1} step={1} style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                
              </Row>

              <Form.Item style={{ marginTop: 24 }}>
                <Button type="primary" htmlType="submit" loading={loading} size="large">
                  保存配置
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </>
      )}
    </div>
  );
};