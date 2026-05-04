import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useUI } from '../contexts/UIContext';
import { 
  Bell, 
  Search, 
  Settings, 
  LayoutDashboard,
  ShieldCheck,
  Menu
} from 'lucide-react';

const Navbar = () => {
  const { user } = useAuth();
  const { isSidebarOpen, setIsSidebarOpen } = useUI();

  return (
    <nav className="h-20 border-b border-white/5 bg-[#0e1117]/80 backdrop-blur-md sticky top-0 z-40 px-4 md:px-8 flex items-center justify-between">
      <div className="flex items-center gap-4 flex-1">
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-2 md:hidden text-gray-400 hover:text-white transition-colors"
        >
          <Menu className="w-6 h-6" />
        </button>

        <div className="relative w-full max-w-md hidden md:block">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input 
            type="text" 
            placeholder="Buscar ativo, setup ou lição..." 
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-6 text-sm text-gray-300 focus:border-emerald-500/30 outline-none transition-all"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        {user ? (
          <>
            <button className="p-3 bg-white/5 rounded-2xl text-gray-500 hover:text-emerald-400 hover:bg-emerald-400/10 transition-all relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-3 right-3 w-2 h-2 bg-rose-500 rounded-full border-2 border-[#0e1117]"></span>
            </button>
            <button className="p-3 bg-white/5 rounded-2xl text-gray-500 hover:text-emerald-400 hover:bg-emerald-400/10 transition-all">
              <Settings className="w-5 h-5" />
            </button>
            <div className="h-8 w-px bg-white/10 mx-2"></div>
            <div className="flex items-center gap-3 pl-2 group cursor-pointer">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-white uppercase italic tracking-tighter">Terminal Live</p>
                <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-widest">{user.displayName || 'Trader'}</p>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-gradient-premium p-0.5 shadow-lg shadow-emerald-500/10 group-hover:scale-105 transition-all">
                <div className="w-full h-full bg-[#0e1117] rounded-[14px] flex items-center justify-center overflow-hidden">
                   {user.photoURL ? <img src={user.photoURL} alt="p" className="w-full h-full object-cover" /> : <LayoutDashboard className="w-5 h-5 text-emerald-400" />}
                </div>
              </div>
            </div>
          </>
        ) : (
          <Link to="/login" className="flex items-center gap-2 px-6 py-3 bg-gradient-premium text-dark font-black rounded-2xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all uppercase italic tracking-tighter text-sm">
            <ShieldCheck className="w-4 h-4" />
            Entrar no Terminal
          </Link>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
