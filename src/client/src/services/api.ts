import axios from 'axios';
import { auth } from './firebase';

const getBaseUrl = () => {
  let url = import.meta.env.VITE_API_URL || 'https://tt-trading-journal.onrender.com/api/v1';
  if (url.endsWith('/api')) {
    url += '/v1';
  }
  return url;
};

const api = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para injetar o Firebase ID Token
api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) {
    try {
      const token = await user.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    } catch (error) {
      console.error('Erro ao recuperar o Firebase ID Token:', error);
    }
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export default api;
