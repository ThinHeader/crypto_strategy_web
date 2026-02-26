export interface LocalSettings {
    primaryPosition: number;
    secondaryPosition: number;
    thirdPosition: number;
    fourthPosition: number;
    autoTranslate: boolean;
    stopLossEnabled: boolean;
    futures_stop_loss_percentage: number;
    darkMode: boolean;
    aiApiKey: string;
    aiBaseUrl: string;
    aiModel: string;
    aiTemperature: number;
    aiMaxTokens: number;
    aiDefaultPrompt: string;
    aiPromptList: { label: string; value: string }[];
    sensitiveWords: string[];
    translationService: 'google' | 'grok';
    targetPercentage: number;
    trailingStopLoss: number;
    takeProfitTime: number;
  }