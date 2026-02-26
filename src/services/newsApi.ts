import { api } from './authApi';
import type { News } from '../types/news';
import OpenAI from "openai";
import { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

// 从 LocalSettings 获取配置
const getAIConfig = () => {
  const savedSettings = localStorage.getItem('localSettings');
  if (savedSettings) {
    const settings = JSON.parse(savedSettings);
    return {
      apiKey: settings.aiApiKey,
      baseURL: settings.aiBaseUrl,
      model: settings.aiModel,
      temperature: Number(settings.aiTemperature),
      maxTokens: Number(settings.aiMaxTokens),
      defaultPrompt: settings.aiDefaultPrompt, // 新增默认 prompt 配置
    };
  }
  return null;
};

export const newsApi = {
  // 获取最新新闻列表
  getLatest: () => api.get<{ success: boolean; data: News[] }>('/latest_news'),

  // 翻译文本
  translate: (text: string) => {
    const googleTranslate = () => fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh&dt=t&q=${encodeURIComponent(text)}`
    ).then(res => res.json());
    
    const backupTranslate = () => fetch(
      `https://t2.translatedict.com/1.php?p1=auto&p2=zh&p3=${encodeURIComponent(text)}`
    ).then(res => res.json());
    
    // 先尝试使用Google翻译，如果失败则使用备用翻译
    return googleTranslate().catch(() => backupTranslate());
  },
  
  // 使用 OpenAI 库调用 AI Agent (例如 Grok)
  callGrokAI: async (
    msg: string,
    prompt?: string,
    options?: {
      model?: string,
      temperature?: number,
      maxTokens?: number,
      apiKey?: string,
      baseURL?: string
    }
  ): Promise<string | null> => {
    try {
      const config = getAIConfig();
      if (!config?.apiKey) {
        throw new Error('AI API Key not configured');
      }

      const client = new OpenAI({
        apiKey: options?.apiKey || config.apiKey,
        baseURL: options?.baseURL || config.baseURL,
        dangerouslyAllowBrowser: true
      });

      // 使用传入的 prompt 或默认 prompt
      const finalPrompt = prompt || config.defaultPrompt || "You are a helpful assistant.";
      
      const messages: ChatCompletionMessageParam[] = [
        { role: "system", content: finalPrompt },
        { role: "user", content: msg }
      ];

      const completion = await client.chat.completions.create({
        model: options?.model || config.model,
        messages: messages,
        temperature: options?.temperature || config.temperature,
        max_tokens: options?.maxTokens || config.maxTokens,
      });

      return completion.choices[0]?.message?.content ?? null;

    } catch (error) {
      console.error('AI-agent 调用失败:', error);
      if (error instanceof Error) {
        console.error('Error details:', error.message);
      }
      return null;
    }
  }
};