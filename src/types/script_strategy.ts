export interface ScriptStrategy {
  _id: string;
  name: string;
  news_keyword: string;
  script_content: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateScriptStrategy {
  name: string;
  news_keyword: string;
  script_content: string;
}

export interface UpdateScriptStrategy {
  id: string;
  data: {
    name?: string;
    news_keyword?: string;
    script_content?: string;
    is_active?: boolean;
  };
}