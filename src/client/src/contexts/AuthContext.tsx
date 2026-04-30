import React, { createContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  signOut, 
  setPersistence,
  browserLocalPersistence
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { auth } from '../services/firebase';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  isMentor: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isMentor, setIsMentor] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Configure persistence
    setPersistence(auth, browserLocalPersistence);

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const idToken = await currentUser.getIdToken();
        setToken(idToken);
        
        // Fetch mentor status
        try {
          // Usamos fetch puro aqui para evitar circular dependency com api.ts se necessário
          const res = await fetch('http://localhost:8000/api/v1/config/me', {
            headers: { 'Authorization': `Bearer ${idToken}` }
          });
          const data = await res.json();
          setIsMentor(data.is_adm || currentUser.email === 'arthursabino08@gmail.com');
        } catch (error) {
          console.error("Erro ao verificar status de mentor:", error);
          setIsMentor(currentUser.email === 'arthursabino08@gmail.com');
        }
      } else {
        setToken(null);
        setIsMentor(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, pass: string) => {
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, isMentor, login, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

