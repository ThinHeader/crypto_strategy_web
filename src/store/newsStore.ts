import { create } from 'zustand';

interface News {
  id: string;
  title: string;
  source: string;
  timestamp: string;
  keywords: string[];
  url: string;
  from: string;
}

interface NewsState {
  news: News[];
  loading: boolean;
  appendNews: (newsItem: News) => void;
  setNews: (news: News[]) => void;
}

export const useNewsStore = create<NewsState>((set) => ({
  news: [],
  loading: false,
  appendNews: (newsItem) => set((state) => {
    const exists = state.news.some(item => item.id === newsItem.id);
    if (exists) {
      return state;
    }
    
    const MAX_NEWS_COUNT = 300;
    let updatedNews = [newsItem, ...state.news];
    
    // 如果超过最大限制，删除最旧的新闻（保留前500条）
    if (updatedNews.length > MAX_NEWS_COUNT) {
      updatedNews = updatedNews.slice(0, MAX_NEWS_COUNT-50);
    }
    
    return { 
      news: updatedNews
    };
  }),
  setNews: (news) => set({ news }),
}));
