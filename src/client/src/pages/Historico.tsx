import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { useAccounts } from '../contexts/AccountContext';
import { 
  History, 
  Search, 
  ArrowUpRight, 
  ArrowDownRight,
  Calendar as CalcIcon,
  TrendingUp,
  AlertCircle,
  FileDown,
  Loader2,
  Trash2,
  Edit3,
  X
} from 'lucide-react';

interface Trade {
  id: string;
  ativo: string;
  direcao: string;
  resultado_r: number;
  data: string;
  setup: string;
  erro_comum?: string;
  licao_do_dia?: string;
  acao?: string;
  imagem_url?: string;
}

const Historico = () => {
  const { user, token } = useAuth();
  const { activeAccountId } = useAccounts();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  
  // Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);

  const fetchData = useCallback(async () => {
    if (!user || !token) return;
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      const params: any = { limit: 200 };
      if (activeAccountId) params.sub_account_id = activeAccountId;

      const res = await axios.get('http://localhost:8000/api/v1/dashboard/trades', {
        headers,
        params
      });
      setTrades(res.data);
    } catch (error) {
      console.error("Error fetching trades:", error);
    } finally {
      setLoading(false);
    }
  }, [user, token, activeAccountId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDeleteTrade = async (id: string) => {
    if (!window.confirm("Deseja realmente excluir este trade?")) return;
    try {
      await axios.delete(`http://localhost:8000/api/v1/trades/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTrades(trades.filter(t => t.id !== id));
    } catch (error) {
      console.error("Erro ao excluir trade:", error);
      alert("Erro ao excluir trade.");
    }
  };

  const handleUpdateTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrade) return;

    try {
      await axios.put(`http://localhost:8000/api/v1/trades/${editingTrade.id}`, editingTrade, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsEditModalOpen(false);
      fetchData();
    } catch (error) {
      console.error("Erro ao atualizar trade:", error);
      alert("Erro ao atualizar trade.");
    }
  };

  const handleExportPDF = async () => {
    if (!token) return;
    try {
      setExporting(true);
      const params: any = {};
      if (activeAccountId) params.sub_account_id = activeAccountId;

      const response = await axios.get('http://localhost:8000/api/v1/reports/pdf', {
        headers: { Authorization: `Bearer ${token}` },
        params,
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Historico_Trades_${new Date().getTime()}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error("Erro ao exportar PDF:", error);
    } finally {
      setExporting(false);
    }
  };

  const filteredTrades = trades.filter(t => {
    const matchesSearch = t.ativo.toLowerCase().includes(search.toLowerCase()) || 
                         t.setup?.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "all" || 
                         (filter === "win" && t.resultado_r > 0) || 
                         (filter === "loss" && t.resultado_r < 0) ||
                         (filter === "be" && Math.abs(t.resultado_r) <= 0.2);
    return matchesSearch && matchesFilter;
  });

  if (loading && !trades.length) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-emerald-400 gap-4">
        <Loader2 className="w-12 h-12 animate-spin" />
        <span className="text-xl font-black italic uppercase tracking-widest animate-pulse">Auditando Histórico...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 animate-in fade-in duration-500 pb-20">
      {/* Header Area */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-12">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 rounded-2xl">
            <History className="w-8 h-8 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Histórico Técnico</h1>
            <p className="text-gray-500 font-medium mt-1">Auditagem cronológica de todas as suas execuções.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportPDF}
            disabled={exporting}
            className="flex items-center gap-2 px-6 py-3 bg-emerald-500 text-dark font-black uppercase text-xs tracking-widest rounded-2xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
            Exportar PDF
          </button>
          
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Buscar Ativo ou Setup..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-11 pr-6 py-3 bg-[#0e1117] border border-white/10 rounded-2xl text-white outline-none focus:border-emerald-500/30 transition-all font-medium text-sm w-full sm:w-64"
            />
          </div>
          
          <select 
             value={filter}
             onChange={(e) => setFilter(e.target.value)}
             className="px-4 py-3 bg-[#0e1117] border border-white/10 rounded-2xl text-white outline-none focus:border-emerald-500/30 transition-all font-medium text-sm cursor-pointer"
          >
             <option value="all">Filtro de Resultado</option>
             <option value="win">Apenas Profit</option>
             <option value="loss">Apenas Loss</option>
             <option value="be">Break-even</option>
          </select>
        </div>
      </div>

      {/* Trades List */}
      <div className="space-y-4">
        {filteredTrades.length > 0 ? (
          filteredTrades.map((trade) => (
            <div key={trade.id} className="group relative bg-[#0e1117] border border-white/5 rounded-3xl p-6 transition-all duration-300 hover:border-emerald-500/20 hover:bg-white/[0.02]">
              <div className="flex flex-wrap items-center justify-between gap-6">
                <div className="flex items-center gap-6">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border shadow-lg ${
                    trade.resultado_r > 0 
                    ? 'bg-emerald-400/5 border-emerald-400/20 shadow-emerald-500/5' 
                    : 'bg-rose-400/5 border-rose-400/20 shadow-rose-500/5'
                  }`}>
                    {trade.resultado_r > 0 ? <ArrowUpRight className="w-6 h-6 text-emerald-400" /> : <ArrowDownRight className="w-6 h-6 text-rose-400" />}
                  </div>
                  
                  <div className="flex flex-col">
                    <div className="flex items-center gap-3">
                      <span className="text-xl font-bold text-white uppercase tracking-tighter italic leading-none">{trade.ativo?.replace('_USDC_PERP', '')}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black tracking-widest uppercase ${
                        trade.direcao === 'LONG' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {trade.direcao || 'LONG'}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 mt-2">
                      <span className="flex items-center gap-1.5 text-xs text-gray-600 font-bold">
                        <CalcIcon className="w-3.5 h-3.5" />
                        {new Date(trade.data).toLocaleDateString('pt-BR')}
                      </span>
                      <span className="flex items-center gap-1.5 text-[10px] text-emerald-400/40 uppercase font-black italic tracking-widest">
                        <TrendingUp className="w-3.5 h-3.5" />
                        {trade.setup || 'SMT'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-12">
                   {/* Correction Action / Punishment */}
                   {trade.acao && (
                      <div className="hidden lg:flex flex-col max-w-[200px]">
                         <span className="text-[10px] font-bold text-gray-700 uppercase mb-1 tracking-widest">Penitência Disciplinar</span>
                         <span className="text-xs text-amber-400/90 font-black flex items-center gap-2 italic leading-tight">
                           <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                           {trade.acao}
                         </span>
                      </div>
                   )}

                   {/* Error Feedback */}
                   {trade.erro_comum && !trade.acao && (
                      <div className="hidden md:flex flex-col">
                         <span className="text-[10px] font-bold text-gray-700 uppercase mb-1 tracking-widest">Falha de Execução</span>
                         <span className="text-xs text-rose-400/70 font-medium flex items-center gap-2">
                           {trade.erro_comum}
                         </span>
                      </div>
                   )}
                   
                   <div className="flex flex-col items-end">
                      <span className="text-[10px] font-bold text-gray-700 uppercase mb-1 tracking-widest text-right">Métrica Técnica</span>
                      <span className={`text-3xl font-black italic tracking-tighter ${trade.resultado_r >= 0 ? 'text-[#39ff14] drop-shadow-[0_0_8px_rgba(57,255,20,0.2)]' : 'text-[#ff4040] drop-shadow-[0_0_8px_rgba(255,64,64,0.2)]'}`}>
                        {trade.resultado_r > 0 ? '+' : ''}{trade.resultado_r?.toFixed(2)}<small className="text-xs font-bold ml-0.5">R</small>
                      </span>
                   </div>
                   
                   <div className="flex items-center gap-2">
                      {trade.imagem_url && (
                        <a 
                          href={trade.imagem_url} 
                          target="_blank" 
                          rel="noreferrer"
                          className="px-3 py-2 bg-[#3b82f6]/10 text-[#3b82f6] rounded-xl text-[10px] font-black uppercase tracking-widest border border-[#3b82f6]/20 hover:bg-[#3b82f6]/20 transition-all flex items-center gap-1 h-[40px] shadow-sm"
                          title="Ver Print"
                        >
                          Print
                        </a>
                      )}
                      <button 
                        onClick={() => { setEditingTrade(trade); setIsEditModalOpen(true); }}
                        className="p-3 bg-white/5 rounded-2xl text-gray-600 hover:text-emerald-400 hover:bg-emerald-400/10 transition-all border border-transparent hover:border-emerald-500/20"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteTrade(trade.id)}
                        className="p-3 bg-white/5 rounded-2xl text-gray-600 hover:text-rose-400 hover:bg-rose-400/10 transition-all border border-transparent hover:border-rose-500/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                   </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="py-24 text-center border-2 border-dashed border-white/5 rounded-[40px] bg-white/[0.01]">
            <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <History className="w-10 h-10 text-gray-700" />
            </div>
            <h3 className="text-2xl font-black text-gray-800 uppercase tracking-tighter italic">Nenhum Registro Disponível</h3>
            <p className="text-gray-700 mt-2 font-medium">Ajuste seus filtros ou mude a conta ativa no terminal.</p>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && editingTrade && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 bg-dark/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-[#0e1117] w-full max-w-xl rounded-[32px] border border-white/10 shadow-2xl p-8 animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">Editar Operação</h2>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 hover:bg-white/5 rounded-xl transition-all"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>
            
            <form onSubmit={handleUpdateTrade} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest pl-1">Ativo</label>
                  <input 
                    type="text"
                    value={editingTrade.ativo}
                    onChange={(e) => setEditingTrade({...editingTrade, ativo: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-white font-bold outline-none focus:border-emerald-500/30"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest pl-1">Resultado (R)</label>
                  <input 
                    type="number"
                    step="0.01"
                    value={editingTrade.resultado_r}
                    onChange={(e) => setEditingTrade({...editingTrade, resultado_r: parseFloat(e.target.value)})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-white font-bold outline-none focus:border-emerald-500/30"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest pl-1">Lição do Dia</label>
                <textarea 
                  value={editingTrade.licao_do_dia || ''}
                  onChange={(e) => setEditingTrade({...editingTrade, licao_do_dia: e.target.value})}
                  rows={3}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-white font-medium outline-none focus:border-emerald-500/30 resize-none"
                />
              </div>

              <button 
                type="submit"
                className="w-full py-4 bg-emerald-500 text-dark font-black uppercase text-xs tracking-widest rounded-2xl hover:bg-emerald-400 transition-all shadow-lg shadow-emerald-500/20"
              >
                Salvar Alterações
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Historico;
