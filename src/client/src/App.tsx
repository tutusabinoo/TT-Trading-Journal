import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from './components/Sidebar';
import { AuthProvider } from './contexts/AuthContext';
import { UIProvider } from './contexts/UIContext';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import { useAuth } from './hooks/useAuth';
import { useUI } from './contexts/UIContext';


// Pages
const LandingPage = lazy(() => import('./pages/LandingPage'));
const PlanosPage = lazy(() => import('./pages/PlanosPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const Sobre = lazy(() => import('./pages/Sobre'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const Execucao = lazy(() => import('./pages/Execucao'));
const Historico = lazy(() => import('./pages/Historico'));
const LancarTrade = lazy(() => import('./pages/LancarTrade'));
const Educacional = lazy(() => import('./pages/Educacional'));

const MentorPage = lazy(() => import('./pages/MentorPage'));
const MentoriaPage = lazy(() => import('./pages/MentoriaPage'));
const BibliotecaPage = lazy(() => import('./pages/BibliotecaPage'));


const HodlerDashboard = lazy(() => import('./pages/HodlerDashboard'));

const HodlerHistory = lazy(() => import('./pages/HodlerHistory'));
const HodlerLaunch = lazy(() => import('./pages/HodlerLaunch'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));


import { Outlet } from 'react-router-dom';

const Layout = () => {
  const { isSidebarCollapsed, isSidebarOpen, setIsSidebarOpen } = useUI();
  
  return (
    <div className="min-h-screen bg-[#0e1117] flex">
      <Sidebar />
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${isSidebarCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        {/* Mobile Hamburger Trigger (Floating) */}
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="fixed top-4 left-4 z-40 p-3 bg-[#1a1d23] border border-white/10 rounded-2xl md:hidden text-emerald-400 shadow-xl shadow-emerald-500/10"
        >
          <Menu className="w-6 h-6" />
        </button>

        <main className="flex-1 pb-12">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const PublicLayout = () => (
  <div className="min-h-screen bg-[#0e1117] flex flex-col">
    <main className="flex-1">
      <Outlet />
    </main>
  </div>
);

const AppRoutes = () => {
  const { user, isMentor } = useAuth();
  
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0e1117] flex items-center justify-center text-emerald-400 font-bold tracking-widest animate-pulse uppercase italic">Sincronizando Terminal...</div>}>
      <Routes>
        {/* Public Layout */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/planos" element={<PlanosPage />} />
          <Route path="/contato" element={<ContactPage />} />
          <Route path="/sobre" element={<Sobre />} />
          <Route path="/login" element={<LoginPage />} />
        </Route>

        {/* Dashboard / Protected Layout */}
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          {/* TRADER MODE ROUTES */}
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/execucao" element={<Execucao />} />
          <Route path="/historico" element={<Historico />} />
          <Route path="/lancar-trade" element={<LancarTrade />} />
          <Route path="/educacional" element={<Educacional />} />
          <Route path="/mentor" element={<MentorPage />} />
          <Route 
            path="/mentoria" 
            element={
              isMentor 
                ? <MentoriaPage /> 
                : <div className="p-20 text-center text-rose-500 font-bold uppercase italic tracking-widest">Acesso Negado: Apenas para Mentores.</div>
            } 
          />

          {/* HODLER MODE ROUTES */}
          <Route path="/hodler-dashboard" element={<HodlerDashboard />} />
          <Route path="/hodler-history" element={<HodlerHistory />} />
          <Route path="/hodler-launch" element={<HodlerLaunch />} />

          {/* PLACEHOLDERS */}
          <Route path="/biblioteca" element={<BibliotecaPage />} />
          <Route path="/calendario" element={<div className="p-20 text-center font-bold text-gray-700 uppercase italic tracking-widest">Sincronizando Calendário Macro...</div>} />
          <Route path="/settings" element={<SettingsPage />} />

          <Route path="/hodler-settings" element={<div className="p-20 text-center font-bold text-blue-900 uppercase italic tracking-widest">Configurações Hodler...</div>} />
        </Route>
      </Routes>
    </Suspense>
  );
};

import { AccountProvider } from './contexts/AccountContext';

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AccountProvider>
          <UIProvider>
            <Router>
              <AppRoutes />
            </Router>
          </UIProvider>
        </AccountProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}


export default App;
