import { 
  collection, 
  query, 
  where, 
  getDocs, 
  orderBy, 
  limit, 
  onSnapshot
} from 'firebase/firestore';
import { db } from './firebase';
import type { Trade } from '../types/trade';

export type { Trade };

/**
 * Retorna a referência da subcoleção de trades do usuário
 */
const getTradesRef = (userId: string) => {
  return collection(db, 'users', userId, 'trades');
};

/**
 * Busca todos os trades de um usuário (SaaS Mode)
 */
export const fetchUserTrades = async (userId: string, subAccountId?: string): Promise<Trade[]> => {
  if (!userId) return [];
  
  let q = query(getTradesRef(userId), orderBy('data', 'desc'));
  
  if (subAccountId) {
    q = query(q, where('conta_id', '==', subAccountId));
  }
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      // Mapeamento de conveniência solicitado pelo usuário
      session: data.session || data.sessao,
      mfe: data.mfe || data.mfe_r,
      mae: data.mae || data.mae_r,
      pnl: data.pnl || data.resultado_r,
      direcao: data.direcao || data.tipo // fallback para o campo tipo do python
    } as Trade;
  });
};

/**
 * Escuta trades em tempo real (Realtime Sync)
 */
export const subscribeToTrades = (
  userId: string, 
  callback: (trades: Trade[]) => void,
  subAccountId?: string
) => {
  if (!userId) return () => {};
  
  let q = query(getTradesRef(userId), orderBy('data', 'desc'), limit(100));
  
  if (subAccountId) {
    q = query(q, where('conta_id', '==', subAccountId));
  }
  
  return onSnapshot(q, (snapshot) => {
    const trades = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        session: data.session || data.sessao,
        mfe: data.mfe || data.mfe_r,
        mae: data.mae || data.mae_r,
        pnl: data.pnl || data.resultado_r,
        direcao: data.direcao || data.tipo
      } as Trade;
    });
    callback(trades);
  });
};
