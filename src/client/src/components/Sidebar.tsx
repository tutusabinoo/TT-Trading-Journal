import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Activity, 
  History, 
  Bot, 
  ClipboardCheck, 
  BookOpen, 
  Calendar, 
  Import, 
  Settings, 
  Users, 
  Wallet, 
  PieChart, 
  PlusSquare,
  LogOut,
  Terminal,
  Zap,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useUI } from '../contexts/UIContext';
import axios from 'axios';


const ADMIN_EMAIL = 'arthursabino08@gmail.com';

const Sidebar = () => {
  const location = useLocation();
  const { user, logout, token } = useAuth();
  const { workMode, setWorkMode, activeAccountId, setActiveAccountId } = useUI();
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (user && token && workMode === 'TRADER') {
      fetchAccounts();
    }
  }, [user, token, workMode]);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:8000/api/v1/trades/accounts', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAccounts(response.data);
      
      // Auto-select first account if none selected
      if (response.data.length > 0 && !activeAccountId) {
        setActiveAccountId(response.data[0].id);
      }
    } catch (error) {
      console.error("Erro ao buscar contas:", error);
    } finally {
      setLoading(false);
    }
  };

  const activeAccount = accounts.find(a => a.id === activeAccountId);


  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Erro ao sair:", error);
    }
  };

  const isActive = (path: string) => location.pathname === path;

  const NavLink = ({ to, icon: Icon, children }: { to: string, icon: any, children: React.ReactNode }) => (
    <Link
      to={to}
      className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 group ${
        isActive(to) 
          ? 'bg-gradient-premium text-dark font-bold shadow-lg shadow-emerald-500/10' 
          : 'text-gray-400 hover:text-emerald-400 hover:bg-white/5'
      }`}
    >
      <Icon className={`w-4 h-4 ${isActive(to) ? 'text-dark' : 'group-hover:text-emerald-400'}`} />
      <span className="text-sm font-medium">{children}</span>
    </Link>
  );

  const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <div className="px-4 mt-6 mb-2">
      <span className="text-[10px] font-bold text-gray-600 uppercase tracking-[0.2em]">{children}</span>
    </div>
  );

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-[#0e1117] border-r border-white/5 z-50 flex flex-col overflow-y-auto">
      {/* Brand Section */}
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-premium flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Terminal className="text-dark w-6 h-6" />
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-xl tracking-tighter text-white leading-none italic">TT TERMINAL</span>
          <span className="text-[10px] text-emerald-500 font-bold tracking-widest uppercase mt-1">Professional</span>
        </div>
      </div>

      {/* Mode Toggle */}
      {user && (
        <div className="px-4 pt-2">
          <div className="bg-white/5 p-1 rounded-2xl flex gap-1 border border-white/5">
            <button 
              onClick={() => setWorkMode('TRADER')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-[11px] font-bold transition-all ${
                workMode === 'TRADER' ? 'bg-gradient-premium text-dark shadow-lg ring-1 ring-white/10' : 'text-gray-500 hover:text-white'
              }`}
            >
              <Zap className="w-3 h-3" />
              Trader
            </button>
            <button 
              onClick={() => setWorkMode('HODLER')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-[11px] font-bold transition-all ${
                workMode === 'HODLER' ? 'bg-blue-600 text-white shadow-lg ring-1 ring-white/10' : 'text-gray-500 hover:text-white'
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
                        ${Number(activeAccount.valor_risco_usd).toFixed(2)}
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

            <SectionTitle>Dashboard</SectionTitle>

            <div className="space-y-1">
              <NavLink to="/dashboard" icon={LayoutDashboard}>Visão Geral</NavLink>
              <NavLink to="/execucao" icon={Activity}>Execução</NavLink>
              <NavLink to="/historico" icon={History}>Histórico de Trades</NavLink>
            </div>

            <SectionTitle>Educacional</SectionTitle>
            <div className="space-y-1">
              <NavLink to="/mentor" icon={Bot}>Mentor IA</NavLink>
              <NavLink to="/educacional" icon={ClipboardCheck}>Checklist & Wiki</NavLink>
              <NavLink to="/biblioteca" icon={BookOpen}>Biblioteca</NavLink>
              <NavLink to="/calendario" icon={Calendar}>Calendário Macro</NavLink>
            </div>

            <SectionTitle>Operações</SectionTitle>
            <div className="space-y-1">
              <NavLink to="/lancar-trade" icon={Import}>Lançar Trade</NavLink>
              <NavLink to="/settings" icon={Settings}>Configurações</NavLink>
            </div>

            {user.email === ADMIN_EMAIL && (
              <>
                <SectionTitle>Mentoria (Admin)</SectionTitle>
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
        <div className="p-4 mt-auto border-t border-white/5 space-y-4">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center border border-white/10 overflow-hidden">
               {user.photoURL ? <img src={user.photoURL} alt="p" /> : <Users className="w-4 h-4 text-gray-500" />}
            </div>
            <div className="flex flex-col min-w-0">
               <span className="text-xs font-bold text-white truncate">{user.displayName || 'Trader'}</span>
               <span className="text-[10px] text-gray-500 truncate">{user.email}</span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white/5 text-gray-400 hover:text-red-400 hover:bg-red-400/5 transition-all duration-300 group border border-transparent hover:border-red-400/10 shadow-sm"
          >
            <LogOut className="w-4 h-4 group-hover:text-red-400" />
            <span className="text-xs font-bold uppercase tracking-wider">Encerrar Sessão</span>
          </button>
          <div className="text-center">
            <span className="text-[10px] text-gray-700 tracking-tighter uppercase font-medium">TT Trading Journal v2.0 © 2026</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
