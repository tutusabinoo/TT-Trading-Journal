import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { useUI } from '../contexts/UIContext';
import { subscribeToTrades } from '../services/tradeService';
import type { Trade } from '../types/trade';

export const useTrades = () => {
  const { user } = useAuth();
  const { activeAccountId } = useUI();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setTrades([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    
    // Inicia a inscrição em tempo real
    const unsubscribe = subscribeToTrades(
      user.uid, 
      (fetchedTrades) => {
        setTrades(fetchedTrades);
        setLoading(false);
        setError(null);
      },
      activeAccountId || undefined
    );

    return () => {
      unsubscribe();
    };
  }, [user, activeAccountId]);

  return { trades, loading, error };
};
