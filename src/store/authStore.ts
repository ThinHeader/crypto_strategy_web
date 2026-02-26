import { create } from 'zustand';
import { authApi } from '../services/authApi';

interface User {
  id: string;
  username: string;
}

interface AuthStore {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  login: (credentials: { username: string; password: string }) => Promise<void>;
  logout: () => void;
}

// 从 localStorage 获取初始状态
const getInitialState = () => ({
  user: localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!) : null,
  token: localStorage.getItem('token'),
  loading: false,
  error: null,
});

export const useAuthStore = create<AuthStore>((set) => ({
  ...getInitialState(),
  login: async (credentials) => {
    set({ loading: true });
    try {
      const response = await authApi.login(credentials);
      const { user, token } = response.data;
      
      // 保存到 localStorage
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', token);
      
      set({ user, token, error: null });
    } catch (error) {
      set({ error: '登录失败' });
      throw error;
    } finally {
      set({ loading: false });
    }
  },
  logout: () => {
    // 清除 localStorage
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    
    set({ user: null, token: null });
  }
}));

// 监听未授权事件
if (typeof window !== 'undefined') {
  window.addEventListener('unauthorized', () => {
    useAuthStore.getState().logout();
  });
}