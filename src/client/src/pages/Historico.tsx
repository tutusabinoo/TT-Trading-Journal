import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { useAccounts } from '../contexts/AccountContext';
import { 
  History, 
  Search, 
  ArrowUp, 
  ArrowDown,
  Calendar as CalendarIcon,
  Edit3,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Filter,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  Briefcase
} from 'lucide-react';

import type { Trade } from '../types/trade';

const Historico = () => {
  const { token } = useAuth();
  const { accounts, activeAccountId } = useAccounts();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  
  // Date Filters
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  
  // Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const params: any = { limit: 500 };
      if (activeAccountId) params.sub_account_id = activeAccountId;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const res = await api.get('/dashboard/trades', {
        params
      });
      
      // Normalização de Dados Legados vs Modernos
      const dataToMap = Array.isArray(res.data) ? res.data : [];
      const normalized = dataToMap.map((t: any) => {
        const direcao = (t.direcao || t.tipo || 'LONG').toUpperCase();
        const pnl = t.pnl_usd ?? t.resultado_financeiro ?? 0;
        const risk = t.valor_risco_r ?? 100;
        const session = t.session || t.sessao || 'N/A';
        const score = t.checklist_score ?? 0;
        
        // Cálculo de Recuperação: se o PnL for 0 mas o R existir
        let finalPnl = pnl;
        if (finalPnl === 0 && t.resultado_r) {
          finalPnl = t.resultado_r * risk;
        }

        return {
          ...t,
          direcao,
          pnl_usd: finalPnl,
          valor_risco_r: risk,
          session,
          checklist_score: score,
          setup: t.setup || 'N/A',
          imagem_url: t.imagem_url || '',
          licao_do_dia: t.licao_do_dia || t.licao || '-'
        };
      });

      setTrades(normalized);
    } catch (error) {
      console.error("Error fetching trades:", error);
    } finally {
      setLoading(false);
    }
  }, [token, activeAccountId, startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDeleteTrade = async (id: string) => {
    if (!window.confirm("Deseja realmente excluir este trade permanentemente?")) return;
    try {
      await api.delete(`/trades/${id}`);
      setTrades(trades.filter(t => t.id !== id));
    } catch (error) {
      console.error("Erro ao excluir trade:", error);
    }
  };

  const handleUpdateTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrade) return;

    try {
      const risk = parseFloat(editingTrade.valor_risco_r?.toString() || "100");
      const pnl = parseFloat(editingTrade.pnl_usd?.toString() || "0");
      const rr = risk !== 0 ? pnl / risk : 0;

      const payload = {
        ativo: editingTrade.ativo,
        direcao: editingTrade.direcao,
        resultado_r: rr,
        pnl_usd: pnl,
        valor_risco_r: risk,
        data: editingTrade.data,
        setup: editingTrade.setup,
        sentimento: editingTrade.sentimento,
        erro_comum: editingTrade.erro_comum,
        licao_do_dia: editingTrade.licao_do_dia,
        mfe: parseFloat(editingTrade.mfe?.toString() || "0"),
        mae: parseFloat(editingTrade.mae?.toString() || "0"),
        session: editingTrade.session,
        checklist_score: parseInt(editingTrade.checklist_score?.toString() || "0"),
        imagem_url: editingTrade.imagem_url
      };

      await api.put(`/trades/${editingTrade.id}`, payload);
      toast.success("Trade atualizado com sucesso!");
      setIsEditModalOpen(false);
      fetchData();
    } catch (error) {
      console.error("Erro ao atualizar trade:", error);
      toast.error("Falha ao salvar alterações.");
    }
  };

  const filteredTrades = trades.filter(t => {
    const term = search.toLowerCase();
    return (t.ativo?.toLowerCase() || "").includes(term) || 
           (t.setup?.toLowerCase() || "").includes(term) ||
           (t.licao_do_dia?.toLowerCase() || "").includes(term) ||
           (t.direcao?.toLowerCase() || "").includes(term);
  });

  const getAccountName = (id?: string) => {
    if (!id) return "N/A";
    const acc = accounts.find(a => a.id === id);
    return acc ? acc.nome : "Conta";
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "N/A";
    try {
      const d = new Date(dateStr);
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }).format(d);
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div className="max-w-[1600px] mx-auto px-6 pt-10 pb-12 animate-in fade-in duration-500">
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8 mb-10">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-[#60B4FF]/10 rounded-2xl border border-[#60B4FF]/20">
            <History className="w-8 h-8 text-[#60B4FF]" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Histórico de Trades</h1>
            <p className="text-slate-500 font-medium mt-1">Gestão completa e manutenção da base de dados operacional.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Date Picker Section */}
          <div className="flex items-center bg-[#0e1117] border border-slate-800 rounded-2xl px-4 py-2 gap-3">
            <CalendarIcon className="w-4 h-4 text-slate-500" />
            <input 
              type="date" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent text-slate-300 text-xs font-bold outline-none uppercase"
            />
            <span className="text-slate-700 font-black">/</span>
            <input 
              type="date" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent text-slate-300 text-xs font-bold outline-none uppercase"
            />
          </div>

          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text" 
              placeholder="Buscar histórico..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-11 pr-6 py-3.5 bg-[#0e1117] border border-slate-800 rounded-2xl text-slate-200 outline-none focus:border-[#60B4FF]/40 transition-all font-medium text-sm w-full sm:w-64"
            />
          </div>
        </div>
      </div>

      {/* Main Table Content */}
      <div className="bg-[#0e1117] border border-slate-800 rounded-[32px] overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-white/[0.02]">
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Data</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Sessão</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Ativo / Subconta</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Direção</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Setup / Score</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">Resultado</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Métricas Excursão</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Feedback Crítico</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Lição</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-20 text-center">
                    <div className="inline-block w-8 h-8 border-4 border-[#60B4FF]/20 border-t-[#60B4FF] rounded-full animate-spin"></div>
                    <p className="mt-4 text-slate-500 font-black uppercase text-[10px] tracking-widest">Carregando base de dados...</p>
                  </td>
                </tr>
              ) : filteredTrades.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-20 text-center text-slate-600 font-black uppercase text-[10px] tracking-widest">
                    Nenhum trade encontrado para o filtro.
                  </td>
                </tr>
              ) : (
                filteredTrades.map((trade) => (
                  <tr key={trade.id} className="hover:bg-white/[0.01] transition-colors group">
                    <td className="px-6 py-4">
                      <span className="text-xs text-slate-400 font-bold">{formatDate(trade.data)}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[10px] font-black text-[#60B4FF] uppercase tracking-widest bg-[#60B4FF]/5 px-2 py-1 rounded border border-[#60B4FF]/10">
                        {trade.session?.includes('Nova York') ? 'NY' : trade.session}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex flex-col">
                          <span className="text-sm font-bold text-white uppercase tracking-tighter">{trade.ativo?.replace('_USDC_PERP', '')}</span>
                          <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest flex items-center gap-1">
                             <Briefcase className="w-2 h-2" /> {getAccountName(trade.conta_id)}
                          </span>
                       </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-black tracking-widest w-fit ${
                        trade.direcao === 'LONG' || trade.direcao === 'BUY' ? 'bg-[#60B4FF]/10 text-[#60B4FF]' : 'bg-slate-500/10 text-slate-500'
                      }`}>
                        {trade.direcao === 'LONG' || trade.direcao === 'BUY' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3 text-slate-500" />}
                        {trade.direcao}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs text-slate-300 font-bold italic tracking-wide">{trade.setup || 'N/A'}</span>
                        <div className="flex items-center gap-1 mt-0.5">
                          {[...Array(8)].map((_, i) => (
                            <div key={i} className={`w-1.5 h-1.5 rounded-full ${i < (trade?.checklist_score ?? 0) ? 'bg-[#60B4FF]' : 'bg-slate-800'}`} />
                          ))}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                        <div className="flex flex-col">
                           <span className={`text-lg font-black italic tracking-tighter leading-none ${
                             (trade.resultado_r ?? trade.pnl ?? 0) >= 0 ? 'text-[#60B4FF]' : 'text-slate-500'
                           }`}>
                             {(trade.resultado_r ?? trade.pnl ?? 0).toFixed(2)}R
                           </span>
                          <span className="text-[10px] font-bold text-slate-500 mt-0.5">
                             ${trade.pnl_usd?.toFixed(2) || '0.00'}
                          </span>
                       </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[9px] font-bold text-slate-600 uppercase tracking-tighter">MFE: {trade.mfe?.toFixed(2) ?? '-'}R</span>
                        <span className="text-[9px] font-bold text-slate-600 uppercase tracking-tighter">MAE: {trade.mae?.toFixed(1) ?? '-'}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex flex-col">
                          <span className="text-xs text-slate-300 font-medium capitalize">{trade.sentimento || '-'}</span>
                          <span className="text-[10px] text-rose-500/80 font-bold uppercase">{trade.erro_comum || ''}</span>
                       </div>
                    </td>
                    <td className="px-6 py-4 max-w-xs">
                      <p className="text-xs text-slate-400 italic line-clamp-2 leading-relaxed">
                        {trade.licao_do_dia || trade.licao || '-'}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => { 
                             setEditingTrade({
                               ...trade,
                               // Garantir que carregamos os campos com os valores atuais
                               pnl_usd: trade.pnl_usd,
                               valor_risco_r: trade.valor_risco_r,
                               direcao: trade.direcao
                             }); 
                             setIsEditModalOpen(true); 
                          }}
                          className="p-2 hover:bg-[#60B4FF]/10 text-slate-500 hover:text-[#60B4FF] rounded-lg transition-all border border-transparent hover:border-[#60B4FF]/20"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteTrade(trade.id)}
                          className="p-2 hover:bg-rose-500/10 text-slate-500 hover:text-rose-500 rounded-lg transition-all border border-transparent hover:border-rose-500/20"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal (Sidebar/Modal Overlay) */}
      {isEditModalOpen && editingTrade && (
        <div className="fixed inset-0 z-[100] flex items-center justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-2xl h-full bg-[#0e1117] border-l border-slate-800 p-10 overflow-y-auto animate-in slide-in-from-right duration-500">
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#60B4FF]/10 rounded-2xl">
                  <Edit3 className="w-6 h-6 text-[#60B4FF]" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">Manutenção Auditiva</h2>
                  <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">{editingTrade.id}</p>
                </div>
              </div>
              <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-white/5 rounded-xl transition-all">
                <X className="w-8 h-8 text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleUpdateTrade} className="space-y-8">
              <div className="grid grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Ativo / Par</label>
                  <input 
                    type="text"
                    value={editingTrade.ativo}
                    onChange={(e) => setEditingTrade({...editingTrade, ativo: e.target.value})}
                    className="w-full bg-white/5 border border-slate-800 rounded-2xl py-4 px-6 text-white font-bold outline-none focus:border-[#60B4FF]/30 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Data</label>
                  <input 
                    type="date"
                    value={editingTrade.data ? editingTrade.data.split('T')[0] : ""}
                    onChange={(e) => setEditingTrade({...editingTrade, data: e.target.value})}
                    className="w-full bg-white/5 border border-slate-800 rounded-2xl py-4 px-6 text-white font-bold outline-none focus:border-[#60B4FF]/30 transition-all text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Sessão Operacional</label>
                  <select 
                    value={editingTrade.session}
                    onChange={(e) => setEditingTrade({...editingTrade, session: e.target.value})}
                    className="w-full bg-white/5 border border-slate-800 rounded-2xl py-4 px-6 text-white font-bold outline-none focus:border-[#60B4FF]/30 appearance-none"
                  >
                    <option value="Ásia">Ásia</option>
                    <option value="Londres">Londres</option>
                    <option value="Nova York">Nova York</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Direção</label>
                  <select 
                    value={editingTrade.direcao}
                    onChange={(e) => setEditingTrade({...editingTrade, direcao: e.target.value})}
                    className="w-full bg-white/5 border border-slate-800 rounded-2xl py-4 px-6 text-white font-bold outline-none focus:border-[#60B4FF]/30 appearance-none"
                  >
                    <option value="LONG">LONG</option>
                    <option value="SHORT">SHORT</option>
                  </select>
                </div>
                 <div className="space-y-2">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Resultado (R) - Prévia</label>
                   <div className="w-full bg-white/5 border border-slate-800 rounded-2xl py-4 px-6 flex items-center justify-between">
                      <span className={`text-2xl font-black italic tracking-tighter ${((editingTrade.pnl_usd || 0) >= 0) ? 'text-[#60B4FF]' : 'text-slate-500'}`}>
                         {((editingTrade.pnl_usd || 0) / (editingTrade.valor_risco_r || 100)).toFixed(2)}R
                      </span>
                   </div>
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Lucro/Prejuízo ($)</label>
                 <div className="relative">
                   <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                   <input 
                     type="number"
                     step="0.01"
                     value={editingTrade.pnl_usd || 0}
                     onChange={(e) => setEditingTrade({...editingTrade, pnl_usd: parseFloat(e.target.value)})}
                     className="w-full bg-white/5 border border-slate-800 rounded-2xl py-4 pl-10 pr-6 text-white font-black outline-none focus:border-[#60B4FF]/30 transition-all text-center"
                   />
                 </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Setup</label>
                    <input 
                      type="text"
                      value={editingTrade.setup || ''}
                      onChange={(e) => setEditingTrade({...editingTrade, setup: e.target.value})}
                      className="w-full bg-white/5 border border-slate-800 rounded-xl py-3 px-4 text-white font-bold outline-none focus:border-[#60B4FF]/30 transition-all"
                    />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">MFE (R)</label>
                    <input 
                      type="number"
                      step="0.01"
                      value={editingTrade.mfe || 0}
                      onChange={(e) => setEditingTrade({...editingTrade, mfe: parseFloat(e.target.value)})}
                      className="w-full bg-white/5 border border-slate-800 rounded-xl py-3 px-4 text-white font-bold outline-none focus:border-[#60B4FF]/30 transition-all"
                    />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">MAE (%)</label>
                    <input 
                      type="number"
                      step="0.1"
                      value={editingTrade.mae || 0}
                      onChange={(e) => setEditingTrade({...editingTrade, mae: parseFloat(e.target.value)})}
                      className="w-full bg-white/5 border border-slate-800 rounded-xl py-3 px-4 text-white font-bold outline-none focus:border-[#60B4FF]/30 transition-all"
                    />
                 </div>
              </div>

              <div className="grid grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Sentimento</label>
                  <input 
                    type="text"
                    value={editingTrade.sentimento || ''}
                    onChange={(e) => setEditingTrade({...editingTrade, sentimento: e.target.value})}
                    placeholder="Ex: Calmo, Ansioso..."
                    className="w-full bg-white/5 border border-slate-800 rounded-2xl py-4 px-6 text-white font-bold outline-none focus:border-[#60B4FF]/30 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Erro Comum</label>
                  <input 
                    type="text"
                    value={editingTrade.erro_comum || ''}
                    onChange={(e) => setEditingTrade({...editingTrade, erro_comum: e.target.value})}
                    placeholder="Ex: FOMO, Stop Curto..."
                    className="w-full bg-white/5 border border-slate-800 rounded-2xl py-4 px-6 text-white font-bold outline-none focus:border-[#60B4FF]/30 transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Checklist (1-8)</label>
                  <input 
                    type="number"
                    min="1"
                    max="8"
                    value={editingTrade.checklist_score || 0}
                    onChange={(e) => setEditingTrade({...editingTrade, checklist_score: parseInt(e.target.value)})}
                    className="w-full bg-white/5 border border-slate-800 rounded-2xl py-4 px-6 text-white font-bold outline-none focus:border-[#60B4FF]/30 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">URL da Imagem (Gráfico / Auditoria)</label>
                <input 
                  type="text"
                  value={editingTrade.imagem_url || ''}
                  onChange={(e) => setEditingTrade({...editingTrade, imagem_url: e.target.value})}
                  placeholder="https://tradingview.com/x/..."
                  className="w-full bg-white/5 border border-slate-800 rounded-2xl py-4 px-6 text-slate-300 font-medium outline-none focus:border-[#60B4FF]/30 transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Lição do Dia / Comentário</label>
                <textarea 
                  value={editingTrade.licao_do_dia || ''}
                  onChange={(e) => setEditingTrade({...editingTrade, licao_do_dia: e.target.value})}
                  rows={4}
                  className="w-full bg-white/5 border border-slate-800 rounded-3xl py-4 px-6 text-slate-300 font-medium outline-none focus:border-[#60B4FF]/30 transition-all resize-none leading-relaxed"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-4 border border-slate-800 text-slate-500 font-black uppercase text-xs tracking-widest rounded-2xl hover:bg-white/5 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="flex-[2] py-4 bg-[#60B4FF] text-slate-900 font-black uppercase text-xs tracking-widest rounded-2xl hover:bg-[#7bc0ff] transition-all shadow-lg shadow-[#60B4FF]/20"
                >
                  Salvar Alterações Auditadas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Historico;
