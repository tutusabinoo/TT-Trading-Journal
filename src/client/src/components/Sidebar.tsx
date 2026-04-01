import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, Mail, LogIn, LayoutDashboard, Terminal, LogOut, Bot } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      console.error("Erro ao sair:", error);
    }
  };

  const menuItems = user 
    ? [
        { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
        { name: 'Mentor IA', icon: Bot, path: '/mentor' },
        { name: 'Contato', icon: Mail, path: '/contato' },
      ]
    : [
        { name: 'Início', icon: Home, path: '/' },
        { name: 'Acesso ao Sistema', icon: LogIn, path: '/login' },
        { name: 'Contato', icon: Mail, path: '/contato' },
      ];

  return (
    <div className="fixed left-0 top-0 h-full w-64 glass border-r border-white/10 z-50 flex flex-col">
      <div className="p-8 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-premium flex items-center justify-center">
          <Terminal className="text-dark w-6 h-6" />
        </div>
        <span className="font-bold text-xl tracking-tight text-gradient">TT Terminal</span>
      </div>

      <nav className="flex-1 mt-10 px-4">
        <div className="space-y-4">
          <div className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 group ${
                    isActive 
                      ? 'bg-gradient-premium text-dark font-bold shadow-lg shadow-emerald-500/20' 
                      : 'text-gray-400 hover:text-emerald-400 hover:bg-white/5'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'text-dark' : 'group-hover:text-emerald-400'}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>

          {user && (
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 text-gray-400 hover:text-red-400 hover:bg-red-400/5 group"
            >
              <LogOut className="w-5 h-5 group-hover:text-red-400" />
              <span>Sair</span>
            </button>
          )}
        </div>
      </nav>

      <div className="p-6 mt-auto border-t border-white/10 text-center">
        <p className="text-xs text-gray-500">Desenvolvido por Arthur Sabino 2026</p>
      </div>
    </div>
  );
};

export default Sidebar;
