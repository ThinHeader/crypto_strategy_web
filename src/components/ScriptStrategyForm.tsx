import React, { useEffect, useMemo } from 'react';
import { Form, Input, Button, Modal, message, Select } from 'antd';
import { useScriptStrategyStore } from '../store/scriptStrategyStore';
import { CreateScriptStrategy, ScriptStrategy } from '../types/script_strategy';
import { useKeywordStore } from '../store/keywordStore';

interface ScriptStrategyFormProps {
  visible: boolean;
  onCancel: () => void;
  initialValues?: ScriptStrategy;
}

const { TextArea } = Input;
const { Option } = Select;

const ScriptStrategyForm: React.FC<ScriptStrategyFormProps> = ({
  visible,
  onCancel,
  initialValues,
}) => {
  const [form] = Form.useForm();
  const { keywords, fetchKeywords } = useKeywordStore();
  const { scriptStrategies, createScriptStrategy, updateScriptStrategy, fetchScriptStrategies, loading } = useScriptStrategyStore();

  // 过滤掉已经被使用的关键词，除非是当前正在编辑的策略使用的关键词
  const availableNewsKeywords = useMemo(() => {
    const usedKeywords = new Set(
      scriptStrategies
        .filter(strategy => !initialValues || strategy._id !== initialValues._id)
        .map(strategy => strategy.news_keyword)
    );
    
    return keywords
      ?.map(keyword => keyword.name)
      .filter(keyword => !usedKeywords.has(keyword)) || [];
  }, [keywords, scriptStrategies, initialValues]);

  useEffect(() => {
    if (visible && initialValues) {
      form.setFieldsValue({
        name: initialValues.name,
        news_keyword: initialValues.news_keyword,
        script_content: initialValues.script_content,
      });
    } else if (visible) {
      fetchKeywords();
      form.resetFields();
    }
  }, [visible, initialValues, form, fetchKeywords]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      if (initialValues) {
        // 更新现有策略
        await updateScriptStrategy({
          id: initialValues._id,
          data: values,
        });
        // 添加这一行来刷新数据
        fetchScriptStrategies();
        message.success('脚本策略更新成功');
      } else {
        // 创建新策略
        await createScriptStrategy(values as CreateScriptStrategy);
        message.success('脚本策略创建成功');
      }
      
      form.resetFields();
      onCancel();
    } catch (error) {
      console.error('表单提交错误:', error);
      message.error('提交失败，请检查表单');
    }
  };

  return (
    <Modal
      title={initialValues ? '编辑脚本策略' : '创建脚本策略'}
      open={visible}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          取消
        </Button>,
        <Button
          key="submit"
          type="primary"
          loading={loading}
          onClick={handleSubmit}
        >
          保存
        </Button>,
      ]}
      width={800}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          name: '',
          news_keyword: '',
          script_content: `// 这里是默认的脚本策略代码
fn on_news() {
    // 在这里编写您的策略逻辑
    
    return "OK";
}`,
        }}
      >
        <Form.Item
          name="name"
          label="策略名称"
          rules={[{ required: true, message: '请输入策略名称' }]}
        >
          <Input placeholder="请输入策略名称" />
        </Form.Item>

        <Form.Item
          name="news_keyword"
          label="新闻关键词"
          rules={[{ required: true, message: '请选择新闻关键词' }]}
        >
          <Select placeholder="请选择新闻关键词">
            {availableNewsKeywords.map(keyword => (
              <Option key={keyword} value={keyword}>{keyword}</Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item
          name="script_content"
          label="脚本策略"
          rules={[{ required: true, message: '请输入脚本策略' }]}
        >
          <TextArea
            placeholder="请输入脚本策略代码"
            autoSize={{ minRows: 10, maxRows: 20 }}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default ScriptStrategyForm;