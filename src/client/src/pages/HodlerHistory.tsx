import { useState, useEffect } from 'react';

import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { 
  History, 
  Search, 

  Download,
  Calendar,
  MoreVertical,
  Coins
} from 'lucide-react';

const HodlerHistory = () => {
  const { user } = useAuth();
  const [holds, setHolds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchData = async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await axios.get('http://localhost:8000/api/v1/hodler/history', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHolds(res.data);
    } catch (error) {
      console.error("Erro ao carregar histórico:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user]);

  const filteredHistory = holds.filter(h => 
    h.ativo.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return (
    <div className="flex h-[70vh] items-center justify-center">
       <div className="text-blue-400 font-bold animate-pulse uppercase tracking-widest italic">Acessando Arquivos do Portfólio...</div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 animate-in slide-in-from-bottom-5 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20">
            <History className="w-8 h-8 text-blue-400" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Histórico de Holds</h1>
            <p className="text-gray-500 font-medium mt-1">Registro cronológico de aportes e posições estratégicas.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-blue-400 transition-colors" />
            <input 
              type="text"
              placeholder="Filtrar por Ativo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-2xl pl-12 pr-6 py-3 text-sm text-white focus:border-blue-500 outline-none w-64 transition-all"
            />
          </div>
          <button className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all text-gray-400 hover:text-white">
            <Download className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-[#0e1117] border border-white/5 rounded-[32px] overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                <th className="px-8 py-6 text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">Ativo / Data</th>
                <th className="px-8 py-6 text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">Quantidade</th>
                <th className="px-8 py-6 text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">Preço de Entrada</th>
                <th className="px-8 py-6 text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">Total Investido</th>
                <th className="px-8 py-6 text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">Notas</th>
                <th className="px-8 py-6 text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredHistory.length > 0 ? (
                filteredHistory.map((h) => (
                  <tr key={h.id} className="hover:bg-white/[0.02] transition-all group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/10 shadow-inner group-hover:scale-110 transition-transform">
                          <Coins className="w-5 h-5 text-blue-400" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-white font-black italic tracking-tight">{h.ativo}</span>
                          <span className="text-[10px] font-bold text-gray-600 uppercase flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {h.data}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-gray-300 font-bold">{h.quantidade}</span>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-gray-300 font-bold">${h.preco_entrada?.toLocaleString()}</span>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <div className="p-1 px-2 bg-emerald-500/10 border border-emerald-500/20 rounded-md">
                          <span className="text-emerald-400 font-black text-sm italic">${h.valor_investido?.toLocaleString()}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6 max-w-xs">
                      <p className="text-xs text-gray-500 truncate italic">"{h.notas || 'Sem observações'}"</p>
                    </td>
                    <td className="px-8 py-6 text-right">
                       <button className="p-2 text-gray-600 hover:text-white transition-colors">
                          <MoreVertical className="w-4 h-4" />
                       </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center text-gray-600 uppercase text-xs font-bold tracking-[0.3em] italic">
                    Nenhum registro encontrado no histórico
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HodlerHistory;
