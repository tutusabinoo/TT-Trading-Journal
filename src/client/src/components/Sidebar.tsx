import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Activity,
  History,
  Bot,
  BookOpen,
  Calendar,
  Import,
  Settings,
  Users,
  Wallet,
  PieChart,
  PlusSquare,
  LogOut,
  Zap,
  ShieldCheck,
  X,
  Menu,
  Briefcase
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useUI } from '../contexts/UIContext';
import { useAccounts } from '../contexts/AccountContext';

interface SidebarProps {
  isOpen?: boolean;
  setIsOpen?: (isOpen: boolean) => void;
  isCollapsed?: boolean;
  setIsCollapsed?: (isCollapsed: boolean) => void;
}

const Sidebar = () => {
  const location = useLocation();
  const { user, logout, isMentor } = useAuth();
  const { 
    workMode, 
    setWorkMode, 
    isSidebarOpen, 
    setIsSidebarOpen, 
    isSidebarCollapsed, 
    setIsSidebarCollapsed 
  } = useUI();
  const { accounts, activeAccount, activeAccountId, setActiveAccountId, loading } = useAccounts();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      navigate('/');
      await logout();
    } catch (error) {
      console.error("Erro ao sair:", error);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  const NavLink = ({ to, icon: Icon, children }: { to: string, icon: any, children: React.ReactNode }) => (
    <Link
      to={to}
      onClick={() => setIsSidebarOpen(false)}
      className={`flex items-center gap-3 ${isSidebarCollapsed ? 'justify-center p-3' : 'px-4 py-2.5'} rounded-xl transition-all duration-200 group ${isActive(to)
        ? 'bg-gradient-premium text-dark font-bold shadow-lg shadow-emerald-500/10'
        : 'text-gray-400 hover:text-emerald-400 hover:bg-white/5'
        }`}
      title={isSidebarCollapsed && typeof children === 'string' ? children : undefined}
    >
      <Icon className={`w-4 h-4 flex-shrink-0 ${isActive(to) ? 'text-dark' : 'group-hover:text-emerald-400'}`} />
      {!isSidebarCollapsed && <span className="text-sm font-medium whitespace-nowrap">{children}</span>}
    </Link>
  );

  const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <div className={`px-4 mt-6 mb-2 ${isSidebarCollapsed ? 'text-center' : ''}`}>
      <span className="text-[10px] font-bold text-gray-600 uppercase tracking-[0.2em]">
        {isSidebarCollapsed ? '•••' : children}
      </span>
    </div>
  );

  return (
    <>
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <div className={`fixed left-0 top-0 h-full bg-[#0e1117] border-r border-white/5 z-50 flex flex-col overflow-y-auto transition-all duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 ${isSidebarCollapsed ? 'w-20' : 'w-64'}`}>
        {/* Brand Section */}
        <div className={`p-4 flex ${isSidebarCollapsed ? 'flex-col items-center gap-4' : 'flex-row items-center justify-between'} relative`}>
          <div className="flex items-center gap-2">
            <img
              src="https://cdn-icons-png.flaticon.com/512/15753/15753726.png"
              alt="TT Logo"
              className="w-8 h-8 drop-shadow-[0_4px_10px_rgba(0,255,163,0.3)] flex-shrink-0"
            />
            {!isSidebarCollapsed && (
              <div className="flex flex-col leading-none">
                <span className="font-black text-sm tracking-tighter italic uppercase bg-clip-text text-transparent bg-gradient-to-r from-[#00FFA3] to-[#0075FF] leading-none">
                  TT Terminal
                </span>
              </div>
            )}
          </div>
          
          <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="hidden md:block p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

      {/* Mode Toggle */}
      {user && !isSidebarCollapsed && (
        <div className="px-4 pt-2">
          <div className="bg-white/5 p-1 rounded-2xl flex gap-1 border border-white/5">
            <button
              onClick={() => setWorkMode('TRADER')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-[11px] font-bold transition-all ${workMode === 'TRADER' ? 'bg-gradient-premium text-dark shadow-lg ring-1 ring-white/10' : 'text-gray-500 hover:text-white'
                }`}
            >
              <Zap className="w-3 h-3" />
              Trader
            </button>
            <button
              onClick={() => setWorkMode('HODLER')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-[11px] font-bold transition-all ${workMode === 'HODLER' ? 'bg-blue-600 text-white shadow-lg ring-1 ring-white/10' : 'text-gray-500 hover:text-white'
                }`}
            >
              <Wallet className="w-3 h-3" />
              Hodler
            </button>
          </div>
        </div>
      )}

      {/* Navigation Tree */}
      <nav className="flex-1 px-2 mt-4 pb-8">
        {!user ? (
          <div className="space-y-1">
            <NavLink to="/" icon={LayoutDashboard}>Vitrine</NavLink>
            <NavLink to="/login" icon={ShieldCheck}>Acesso</NavLink>
            <NavLink to="/contato" icon={Users}>Contato</NavLink>
          </div>
        ) : workMode === 'TRADER' ? (
          <>
            {/* Account Selector Section */}
            {!isSidebarCollapsed ? (
              <div className="px-2 mb-4">
                <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-2 px-1">
                    Conta Ativa
                  </label>
                  <select
                    value={activeAccountId || ''}
                    onChange={(e) => setActiveAccountId(e.target.value)}
                    className="w-full bg-[#1a1d23] text-white text-xs font-bold py-2 px-3 rounded-xl border border-white/10 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 appearance-none cursor-pointer"
                  >
                    {loading ? (
                      <option>Carregando...</option>
                    ) : accounts.length === 0 ? (
                      <option>Nenhuma conta</option>
                    ) : (
                      accounts.map(acc => (
                        <option key={acc.id} value={acc.id}>{acc.nome}</option>
                      ))
                    )}
                  </select>

                  {activeAccount && (
                    <div className="mt-3 px-1 flex flex-col gap-1">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-gray-500">Valor de 1R:</span>
                        <span className="text-emerald-400 font-bold">
                          ${((Number(activeAccount.tamanho_banca_usd || 0) * Number(activeAccount.risco_pct || 0)) / 100).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="text-gray-500">Risco:</span>
                        <span className="text-white font-bold">{activeAccount.risco_pct}%</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex justify-center mb-4 mt-2" title={activeAccount ? activeAccount.nome : "Conta"}>
                <Briefcase className="w-5 h-5 text-gray-500" />
              </div>
            )}

            <SectionTitle>Dashboard</SectionTitle>

            <div className="space-y-1">
              <NavLink to="/dashboard" icon={LayoutDashboard}>Visão Geral</NavLink>
              <NavLink to="/execucao" icon={Activity}>Execução</NavLink>
              <NavLink to="/historico" icon={History}>Histórico de Trades</NavLink>
            </div>

            <SectionTitle>Educacional</SectionTitle>
            <div className="space-y-1">
              <NavLink to="/mentor" icon={Bot}>Mentor IA</NavLink>
              <NavLink to="/biblioteca" icon={BookOpen}>Biblioteca</NavLink>
              <NavLink to="/calendario" icon={Calendar}>Calendário Macro</NavLink>
            </div>

            <SectionTitle>Operações</SectionTitle>
            <div className="space-y-1">
              <NavLink to="/lancar-trade" icon={Import}>Lançar Trade</NavLink>
              <NavLink to="/settings" icon={Settings}>Configurações</NavLink>
            </div>

            {isMentor && (
              <>
                <SectionTitle>Área do Mentor</SectionTitle>
                <div className="space-y-1">
                  <NavLink to="/mentoria" icon={Users}>Mentorados</NavLink>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            <SectionTitle>Hodler</SectionTitle>
            <div className="space-y-1">
              <NavLink to="/hodler-dashboard" icon={PieChart}>Portfolio Dashboard</NavLink>
              <NavLink to="/hodler-history" icon={History}>Histórico de Holds</NavLink>
            </div>

            <SectionTitle>Gerenciar</SectionTitle>
            <div className="space-y-1">
              <NavLink to="/hodler-launch" icon={PlusSquare}>Lançar Holds</NavLink>
              <NavLink to="/hodler-settings" icon={Settings}>Configurações Hodler</NavLink>
            </div>
          </>
        )}
      </nav>

      {/* Footer / User */}
      {user && (
        <div className={`p-4 mt-auto border-t border-white/5 ${isSidebarCollapsed ? 'flex flex-col items-center gap-4' : 'space-y-4'}`}>
          <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center' : 'gap-3 px-2'}`}>
            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center border border-white/10 overflow-hidden flex-shrink-0">
              {user.photoURL ? <img src={user.photoURL} alt="p" className="w-full h-full object-cover" /> : <Users className="w-4 h-4 text-gray-500" />}
            </div>
            {!isSidebarCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-white truncate">{user.displayName || 'Trader'}</span>
                <span className="text-[10px] text-gray-500 truncate">{user.email}</span>
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            title="Encerrar Sessão"
            className={`flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/5 text-gray-400 hover:text-red-400 hover:bg-red-400/5 transition-all duration-300 group border border-transparent hover:border-red-400/10 shadow-sm ${isSidebarCollapsed ? 'w-10 h-10 p-0' : 'w-full px-4'}`}
          >
            <LogOut className="w-4 h-4 flex-shrink-0 group-hover:text-red-400" />
            {!isSidebarCollapsed && <span className="text-xs font-bold uppercase tracking-wider">Encerrar Sessão</span>}
          </button>
        </div>
      )}
    </div>
  </>
);
};

export default Sidebar;
