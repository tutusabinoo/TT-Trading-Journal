import React, { createContext, useContext, useState } from 'react';


type WorkMode = 'TRADER' | 'HODLER';

interface UIContextType {
  workMode: WorkMode;
  setWorkMode: (mode: WorkMode) => void;
  activeAccountId: string | null;
  setActiveAccountId: (id: string | null) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  isSidebarCollapsed: boolean;
  setIsSidebarCollapsed: (isCollapsed: boolean) => void;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

export const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workMode, setWorkModeState] = useState<WorkMode>(() => {
    const saved = localStorage.getItem('tt_work_mode');
    return (saved as WorkMode) || 'TRADER';
  });

  const [activeAccountId, setActiveAccountIdState] = useState<string | null>(() => {
    return localStorage.getItem('tt_active_account_id');
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsedState] = useState(() => {
    return localStorage.getItem('tt_sidebar_collapsed') === 'true';
  });

  const setWorkMode = (mode: WorkMode) => {
    setWorkModeState(mode);
    localStorage.setItem('tt_work_mode', mode);
  };

  const setActiveAccountId = (id: string | null) => {
    setActiveAccountIdState(id);
    if (id) {
      localStorage.setItem('tt_active_account_id', id);
    } else {
      localStorage.removeItem('tt_active_account_id');
    }
  };

  const setIsSidebarCollapsed = (isCollapsed: boolean) => {
    setIsSidebarCollapsedState(isCollapsed);
    localStorage.setItem('tt_sidebar_collapsed', String(isCollapsed));
  };

  return (
    <UIContext.Provider value={{ 
      workMode, 
      setWorkMode, 
      activeAccountId, 
      setActiveAccountId,
      isSidebarOpen,
      setIsSidebarOpen,
      isSidebarCollapsed,
      setIsSidebarCollapsed
    }}>
      {children}
    </UIContext.Provider>
  );
};


export const useUI = () => {
  const context = useContext(UIContext);
  if (!context) {
    throw new Error('useUI must be used within a UIProvider');
  }
  return context;
};
