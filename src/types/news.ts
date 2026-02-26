export interface KeywordMatch {
  keyword: string;
  position: number;
  trade_direction: string;
  weight: number;
}

export interface KeywordMatches {
  trade_direction: string;
  matches: {
    news: KeywordMatch[];
    long: KeywordMatch[];
    short: KeywordMatch[];
    ignore: KeywordMatch[];
  };
}

export interface News {
  id: string;
  title: string;
  source: string;
  timestamp: string;
  keywords: string[];
  from: string;
  url?: string;
  keyword_matches?: KeywordMatches;
} 