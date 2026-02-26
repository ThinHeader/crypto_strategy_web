import React, { useEffect } from 'react';
import { Form, Input, Modal, Select, InputNumber, Button } from 'antd';
import type { Keyword } from '../types/keyword';
import { KeywordType, TradeDirection, TakeProfitType } from '../types/keyword';

interface KeywordFormProps {
  visible: boolean;
  initialValues?: Keyword | null;
  onCancel: () => void;
  onSubmit: (values: Partial<Keyword>) => Promise<void>;
}

export const KeywordForm: React.FC<KeywordFormProps> = ({
  visible,
  initialValues,
  onCancel,
  onSubmit,
}) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (visible) {
      form.setFieldsValue(initialValues);
    } else {
      form.resetFields();
    }
  }, [visible, initialValues, form]);

  return (
    <Modal
      title={initialValues ? '编辑关键词' : '添加关键词'}
      open={visible}
      onCancel={onCancel}
      onOk={() => form.submit()}
      destroyOnClose
      width={800}
    >
      {visible && (
        <Form
          form={form}
          layout="vertical"
          initialValues={initialValues || {}}
          onFinish={onSubmit}
        >
          <Form.Item name="id" hidden>
            <Input />
          </Form.Item>
          
          <Form.Item
            name="name"
            label="关键词名称"
            rules={[{ required: true, message: '请输入关键词名称' }]}
          >
            <Input placeholder="请输入关键词名称" />
          </Form.Item>

          <Form.List name="trade_keywords">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field, index) => (
                  <div key={field.key} style={{ border: '1px solid #e4bb04', padding: '16px', marginBottom: '16px' }}>
                    <Form.Item
                      {...field}
                      label="交易关键词"
                      name={[field.name, 'name']}
                      rules={[{ required: true, message: '请输入交易关键词' }]}
                    >
                      <Input placeholder="请输入交易关键词" />
                    </Form.Item>

                    <Form.Item
                      {...field}
                      label="交易方向"
                      name={[field.name, 'direction']}
                      rules={[{ required: true, message: '请选择交易方向' }]}
                    >
                      <Select
                        onChange={(value) => {
                          if (value === 'ignore') {
                            form.setFieldValue(['trade_keywords', field.name, 'position_size'], undefined);
                            form.setFieldValue(['trade_keywords', field.name, 'spot_position_size'], undefined);
                            form.setFieldValue(['trade_keywords', field.name, 'take_profit_strategies'], []);
                          }
                        }}
                      >
                        <Select.Option value="long">做多</Select.Option>
                        <Select.Option value="short">做空</Select.Option>
                        <Select.Option value="ignore">不交易</Select.Option>
                      </Select>
                    </Form.Item>

                    <Form.Item
                      noStyle
                      shouldUpdate={(prevValues, curValues) => {
                        return prevValues?.trade_keywords?.[field.name]?.direction !== 
                               curValues?.trade_keywords?.[field.name]?.direction;
                      }}
                    >
                      {() => {
                        const isIgnore = form.getFieldValue(['trade_keywords', field.name, 'direction']) === 'ignore';
                        return (
                          <>
                            <Form.Item
                              {...field}
                              label="binance合约仓位大小"
                              name={[field.name, 'position_size']}
                              rules={[
                                ({ getFieldValue }) => ({
                                  required: getFieldValue(['trade_keywords', field.name, 'direction']) !== 'ignore',
                                  message: '请输入binance合约仓位大小'
                                })
                              ]}
                            >
                              <InputNumber 
                                min={0}
                                step={1}
                                placeholder="请输入binance合约仓位数量"
                                disabled={isIgnore}
                              />
                            </Form.Item>
                            <Form.Item
                              {...field}
                              label="binance现货仓位大小"
                              name={[field.name, 'spot_position_size']}
                              rules={[
                                ({ getFieldValue }) => ({
                                  required: getFieldValue(['trade_keywords', field.name, 'direction']) !== 'ignore',
                                  message: '请输入binance现货仓位大小'
                                })
                              ]}
                            >
                              <InputNumber 
                                min={0}
                                step={1}
                                placeholder="请输入binance现货仓位数量"
                                disabled={isIgnore}
                              />
                            </Form.Item>
                            <Form.Item
                              {...field}
                              label="bybit合约仓位大小"
                              name={[field.name, 'bybit_futures_position_size']}
                              rules={[
                                ({ getFieldValue }) => ({
                                  required: getFieldValue(['trade_keywords', field.name, 'direction']) !== 'ignore',
                                  message: '请输入bybit合约仓位大小'
                                })
                              ]}
                            >
                              <InputNumber 
                                min={0}
                                step={1}
                                placeholder="请输入合约仓位数量"
                                disabled={isIgnore}
                              />
                            </Form.Item>
                            <Form.Item
                              {...field}
                              label="合约止损百分比"
                              name={[field.name, 'futures_stop_loss_percentage']}
                              rules={[
                                ({ getFieldValue }) => ({
                                  required: getFieldValue(['trade_keywords', field.name, 'direction']) !== 'ignore',
                                  message: '请输入合约止损百分比'
                                })
                              ]}
                            >
                              <InputNumber 
                                min={0}
                                max={1}
                                step={0.01}
                                placeholder="请输入合约止损百分比，例如0.1表示10%"
                                disabled={isIgnore}
                              />
                            </Form.Item>
                            
                            <Form.Item
                              {...field}
                              label="币安优先"
                              name={[field.name, 'binance_priority']}
                            >
                              <Select disabled={isIgnore}>
                                <Select.Option value={true}>是</Select.Option>
                                <Select.Option value={false}>否</Select.Option>
                              </Select>
                            </Form.Item>

                            <Form.List name={[field.name, 'take_profit_strategies']}>
                              {(strategyFields, { add: addStrategy, remove: removeStrategy }) => (
                                <>
                                  {strategyFields.map((strategyField, strategyIndex) => (
                                    <div 
                                      key={strategyField.key} 
                                      style={{ 
                                        marginBottom: '8px',
                                        border: '1px solid #a79c6f',
                                        borderRadius: '8px',
                                        padding: '16px'
                                      }}
                                    >
                                      <Form.Item
                                        {...strategyField}
                                        label="止盈类型"
                                        name={[strategyField.name, 'strategy_type']}
                                        rules={[{ required: true, message: '请选择止盈类型' }]}
                                      >
                                        <Select>
                                          <Select.Option value="time_based">定时止盈</Select.Option>
                                          <Select.Option value="percentage_based">百分比止盈</Select.Option>
                                          <Select.Option value="trailing_stop_loss">追踪止损</Select.Option>
                                        </Select>
                                      </Form.Item>

                                      <Form.Item
                                        noStyle
                                        shouldUpdate={(prevValues, curValues) => {
                                          return prevValues?.trade_keywords?.[index]?.take_profit_strategies?.[strategyIndex]?.strategy_type !==
                                                 curValues?.trade_keywords?.[index]?.take_profit_strategies?.[strategyIndex]?.strategy_type;
                                        }}
                                      >
                                        {({ getFieldValue }) => {
                                          const strategyType = getFieldValue(['trade_keywords', index, 'take_profit_strategies', strategyIndex, 'strategy_type']);
                                          
                                          return strategyType === 'time_based' ? (
                                            <Form.Item
                                              {...strategyField}
                                              label="止盈时间(秒)"
                                              name={[strategyField.name, 'time_seconds']}
                                              rules={[{ required: true, message: '请输入止盈时间' }]}
                                            >
                                              <InputNumber min={1} step={1} />
                                            </Form.Item>
                                          ) : strategyType === 'percentage_based' ? (
                                            <Form.Item
                                              {...strategyField}
                                              label="目标止盈比例"
                                              name={[strategyField.name, 'target_percentage']}
                                              rules={[{ required: true, message: '请输入目标止盈比例' }]}
                                            >
                                              <InputNumber min={0} step={0.01} addonAfter="%" />
                                            </Form.Item>
                                          ) : strategyType === 'trailing_stop_loss'? (
                                            <Form.Item
                                              {...strategyField}
                                              label="追踪止损比率"
                                              name={[strategyField.name, 'trailing_rate']}
                                              rules={[{ required: true, message: '请输入追踪止损比率' }]}
                                            >
                                              <InputNumber min={0.1} step={0.1} max={10.0} addonAfter="%" />
                                            </Form.Item>
                                          ) : null;
                                        }}
                                      </Form.Item>

                                      <Button type="link" onClick={() => removeStrategy(strategyField.name)}>
                                        删除止盈策略
                                      </Button>
                                    </div>
                                  ))}
                                  <Button 
                                    type="dashed" 
                                    onClick={() => addStrategy()} 
                                    block
                                    disabled={isIgnore}
                                  >
                                    添加止盈策略
                                  </Button>
                                </>
                              )}
                            </Form.List>
                          </>
                        );
                      }}
                    </Form.Item>

                    <Button type="link" onClick={() => remove(field.name)} style={{ marginTop: '8px' }}>
                      删除交易关键词
                    </Button>
                  </div>
                ))}
                <Button type="dashed" onClick={() => add()} block>
                  添加交易关键词
                </Button>
              </>
            )}
          </Form.List>
        </Form>
      )}
    </Modal>
  );
};