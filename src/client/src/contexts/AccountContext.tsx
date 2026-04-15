import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';

interface Account {
  id: string;
  nome: string;
  valor_risco_usd: number;
  risco_pct: number;
}

interface AccountContextType {
  accounts: Account[];
  activeAccount: Account | null;
  activeAccountId: string | null;
  setActiveAccountId: (id: string | null) => void;
  loading: boolean;
  refreshAccounts: () => Promise<void>;
}

const AccountContext = createContext<AccountContextType | undefined>(undefined);

export const AccountProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [activeAccountId, setActiveAccountIdState] = useState<string | null>(() => {
    return localStorage.getItem('tt_active_account_id');
  });
  const [loading, setLoading] = useState(true);

  const refreshAccounts = async () => {
    if (!user || !token) return;
    try {
      const response = await axios.get('http://localhost:8000/api/v1/config/accounts', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAccounts(response.data);
      
      if (response.data.length > 0 && !activeAccountId) {
        setActiveAccountId(response.data[0].id);
      }
    } catch (error) {
      console.error('Erro ao buscar contas:', error);
    } finally {
      setLoading(false);
    }
  };

  const setActiveAccountId = (id: string | null) => {
    setActiveAccountIdState(id);
    if (id) {
      localStorage.setItem('tt_active_account_id', id);
    } else {
      localStorage.removeItem('tt_active_account_id');
    }
  };

  const activeAccount = accounts.find(a => a.id === activeAccountId) || null;

  useEffect(() => {
    if (user && token) {
      refreshAccounts();
    } else {
      setAccounts([]);
      setActiveAccountIdState(null);
      setLoading(false);
    }
  }, [user, token]);

  return (
    <AccountContext.Provider value={{ 
      accounts, 
      activeAccount, 
      activeAccountId, 
      setActiveAccountId, 
      loading, 
      refreshAccounts 
    }}>
      {children}
    </AccountContext.Provider>
  );
};

export const useAccounts = () => {
  const context = useContext(AccountContext);
  if (context === undefined) {
    throw new Error('useAccounts must be used within an AccountProvider');
  }
  return context;
};
