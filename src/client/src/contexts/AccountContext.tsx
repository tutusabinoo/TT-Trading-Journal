import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';

interface Account {
  id: string;
  nome: string;
  tamanho_banca_usd: number;
  risco_pct: number;
  print_obrigatorio: string;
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
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [activeAccountId, setActiveAccountIdState] = useState<string | null>(() => {
    return localStorage.getItem('tt_active_account_id');
  });
  const [loading, setLoading] = useState(true);

  const refreshAccounts = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await api.get('/config/accounts');
      const data = response.data;
      setAccounts(Array.isArray(data) ? data : []);
      
      if (Array.isArray(data) && data.length > 0 && !activeAccountId) {
        setActiveAccountId(data[0].id);
      }
    } catch (error: any) {
      console.error('Erro ao buscar contas:', error);
      if (error.response?.status === 401) {
        console.warn("Sessão expirada (401). Tentando forçar o refresh do token...");
        if (user) {
          try {
            await user.getIdToken(true);
          } catch (e) {
            console.error("Falha ao renovar token.", e);
          }
        }
      }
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

  const activeAccount = (accounts || []).find(a => a.id === activeAccountId) || null;

  useEffect(() => {
    if (user) {
      refreshAccounts();
    } else {
      setAccounts([]);
      setActiveAccountIdState(null);
      setLoading(false);
    }
  }, [user]);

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
