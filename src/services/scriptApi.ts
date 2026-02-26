import { api } from './authApi';

export interface ScriptExecuteRequest {
  script: string;
  variables: Record<string, any>;
}

export interface ScriptExecuteResponse {
  success: boolean;
  result?: any;
  error?: string;
}

export const scriptApi = {
  execute: (data: ScriptExecuteRequest) => {
    return api.post<ScriptExecuteResponse>('/script/eval', data);
  }
};