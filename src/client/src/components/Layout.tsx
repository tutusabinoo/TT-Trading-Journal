import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useState } from 'react';
import { Menu } from 'lucide-react';

const Layout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-dark">
      <Sidebar 
        isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} 
        isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed}
      />
      
      {/* Overlay Mobile */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <main className={`flex-1 flex flex-col min-h-screen overflow-x-hidden transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        {/* Header Mobile */}
        <div className="md:hidden flex items-center justify-between p-4 border-b border-white/5 bg-[#0e1117] sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <img src="https://cdn-icons-png.flaticon.com/512/15753/15753726.png" className="w-6 h-6 drop-shadow-[0_2px_5px_rgba(0,255,163,0.3)]" alt="Logo" />
            <span className="font-black text-sm italic uppercase bg-clip-text text-transparent bg-gradient-to-r from-[#00FFA3] to-[#0075FF]">TT Terminal</span>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(true)} 
            className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 md:p-12 overflow-y-auto flex-1">
          <div className="max-w-6xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Layout;
