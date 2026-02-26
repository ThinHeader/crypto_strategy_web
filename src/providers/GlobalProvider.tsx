import React, { useEffect } from 'react';
import { useGlobalStore } from '../stores/globalStore';

export const GlobalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initializeApp = useGlobalStore(state => state.initializeApp);

  useEffect(() => {
    initializeApp();
  }, [initializeApp]);

  return <>{children}</>;
}; 