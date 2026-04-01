import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Suspense, Component } from 'react';
import type { ReactNode } from 'react';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import ContactPage from './pages/ContactPage';
import LoginPage from './pages/LoginPage';

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-dark text-white p-6 text-center">
          <h1 className="text-3xl font-bold mb-4">Algo deu errado.</h1>
          <p className="text-gray-400 mb-6">Estamos trabalhando para corrigir isso.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-6 py-3 bg-gradient-premium text-dark font-bold rounded-xl"
          >
            Recarregar Página
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <Suspense fallback={<div className="min-h-screen bg-dark flex items-center justify-center text-emerald-400">Carregando...</div>}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<LandingPage />} />
                <Route path="contato" element={<ContactPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route 
                  path="dashboard" 
                  element={
                    <ProtectedRoute>
                      <div className="text-center py-20 text-4xl font-bold text-gray-500">
                        Dashboard em Desenvolvimento
                      </div>
                    </ProtectedRoute>
                  } 
                />
              </Route>
            </Routes>
          </Suspense>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
