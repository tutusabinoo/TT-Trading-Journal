import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import StatCard from '../components/Dashboard/StatCard';
import { 
  Loader2, 
  Users, 
  Search, 
  ShieldCheck, 
  Target, 
  TrendingUp, 
  Zap, 
  Layers,
  ChevronRight,
  EyeOff,
  BarChart3,
  User,
  History,
  Image as ImageIcon,
  ExternalLink,
  Filter,
  Terminal,
  Calendar,
  X
} from 'lucide-react';

const MentoriaPage = () => {
  const { user, token } = useAuth();
  const [activeTab, setActiveTab] = useState<'individual' | 'comunidade'>('individual');
  const [loading, setLoading] = useState(true);
  const [mentees, setMentees] = useState<any[]>([]);
  const [selectedMentee, setSelectedMentee] = useState<any>(null);
  const [menteeTrades, setMenteeTrades] = useState<any[]>([]);
  const [menteeSummary, setMenteeSummary] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Filtros de Data
  const [filterMode, setFilterMode] = useState<'all' | 'custom'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // 1. Fetch inicial dos mentorados
  useEffect(() => {
    if (user && token) {
      fetchMentees();
    }
  }, [user, token]);

  // 2. Efeito reativo para carregar dados do aluno selecionado ou mudança de filtro
  useEffect(() => {
    if (selectedMentee?.user_id) {
      // Limpeza imediata antes do novo fetch
      setMenteeTrades([]);
      setMenteeSummary(null);
      
      const params: any = {};
      if (filterMode === 'custom') {
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
      }
      
      fetchMenteeData(selectedMentee.user_id, params);
    }
  }, [selectedMentee?.user_id, filterMode, startDate, endDate]);

  const fetchMentees = async () => {
    try {
      setLoading(true);
      const response = await api.get('/mentor/mentees');
      setMentees(response.data);
    } catch (error) {
      console.error("Erro ao buscar mentorados:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMenteeData = async (menteeId: string, params: any = {}) => {
    try {
      setLoadingData(true);
      
      // Converte params para query string se houver
      const queryParams = new URLSearchParams(params).toString();
      const tradesUrl = `/mentor/mentees/${menteeId}/trades${queryParams ? `?${queryParams}` : ''}`;
      const summaryUrl = `/mentor/mentees/${menteeId}/summary${queryParams ? `?${queryParams}` : ''}`;

      // Fetch trades and summary in parallel
      const [tradesRes, summaryRes] = await Promise.all([
        api.get(tradesUrl),
        api.get(summaryUrl)
      ]);
      setMenteeTrades(tradesRes.data);
      setMenteeSummary(summaryRes.data);
    } catch (error) {
      console.error("Erro ao buscar dados do mentorado:", error);
    } finally {
      setLoadingData(false);
    }
  };

  const selectMentee = (mentee: any) => {
    setSelectedMentee(mentee);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-blue-400 gap-4">
        <Loader2 className="w-12 h-12 animate-spin" />
        <span className="text-xl font-black italic uppercase tracking-widest animate-pulse">
          Sincronizando Terminal de Mentoria...
        </span>
      </div>
    );
  }

  const filteredMentees = mentees.filter(m => 
    m.nome.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const fmt = (val: any, decimals: number = 1) => {
    if (val === undefined || val === null || isNaN(val)) return "0.0";
    return Number(val).toFixed(decimals);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 pt-10 pb-20 animate-in fade-in duration-700">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-2xl">
            <ShieldCheck className="w-8 h-8 text-blue-400" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white uppercase tracking-tighter italic leading-none">Área do Mentor</h1>
            <p className="text-slate-500 font-bold text-xs uppercase tracking-widest mt-2 flex items-center gap-2">
              <Terminal className="w-3 h-3" /> Supervisão Técnica & Auditoria
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="bg-slate-900/50 p-1 rounded-xl border border-slate-800 flex gap-1">
          <button
            onClick={() => setActiveTab('individual')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'individual' 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' 
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <User className="w-3.5 h-3.5" /> Supervisão Individual
          </button>
          <button
            onClick={() => setActiveTab('comunidade')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'comunidade' 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' 
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Estatísticas da Comunidade
          </button>
        </div>
      </div>

      {activeTab === 'individual' ? (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Mentees Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
              <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                <input 
                  type="text" 
                  placeholder="Buscar aluno..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all"
                />
              </div>

              <h3 className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mb-4 flex items-center gap-2">
                <Users className="w-3.5 h-3.5" /> Alunos Compartilhados
              </h3>
              
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                {filteredMentees.map(m => (
                  <button
                    key={m.user_id}
                    onClick={() => selectMentee(m)}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border group ${
                      selectedMentee?.user_id === m.user_id 
                      ? 'bg-blue-600 border-blue-500/30 text-white shadow-lg shadow-blue-500/20' 
                      : 'bg-slate-950/50 border-slate-800/50 text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <div className="flex flex-col items-start min-w-0">
                      <span className="text-sm font-bold truncate w-full">{m.nome}</span>
                      <span className="text-[10px] opacity-40 truncate w-full tracking-wider">{m.email}</span>
                    </div>
                    <ChevronRight className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 ${
                      selectedMentee?.user_id === m.user_id ? 'text-white' : 'text-slate-700'
                    }`} />
                  </button>
                ))}
                
                {filteredMentees.length === 0 && (
                  <div className="text-center py-10">
                    <p className="text-slate-600 text-xs italic">Nenhum aluno encontrado.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mentee Viewport */}
          <div className="lg:col-span-3">
            {selectedMentee ? (
              <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
                {/* Profile Banner & Filters */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center shadow-lg shadow-blue-900/20">
                      <User className="text-white w-8 h-8" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter leading-none">{selectedMentee.nome}</h2>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[10px] font-bold rounded-md border border-blue-500/20 uppercase tracking-widest">Aluno TT</span>
                        <span className="text-slate-500 text-[10px] font-medium">{selectedMentee.email}</span>
                      </div>
                    </div>
                  </div>

                  {/* Date Filters */}
                  <div className="flex items-center gap-2 bg-slate-900/50 p-1.5 rounded-2xl border border-slate-800">
                    <button
                      onClick={() => setFilterMode('all')}
                      className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        filterMode === 'all' 
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10' 
                        : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      Padrão
                    </button>
                    <button
                      onClick={() => setFilterMode('custom')}
                      className={`flex items-center gap-2 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                        filterMode === 'custom' 
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10' 
                        : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <Calendar className="w-3 h-3" /> Aplicar Filtro
                    </button>
                  </div>
                </div>

                {/* Custom Date Inputs */}
                {filterMode === 'custom' && (
                  <div className="bg-slate-900 border border-blue-500/20 rounded-2xl p-4 flex flex-wrap items-center gap-4 animate-in slide-in-from-top-2 duration-300">
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Início:</span>
                      <input 
                        type="date" 
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Fim:</span>
                      <input 
                        type="date" 
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50"
                      />
                    </div>
                    <button 
                      onClick={() => { setStartDate(''); setEndDate(''); setFilterMode('all'); }}
                      className="ml-auto p-1.5 hover:bg-white/5 rounded-lg text-slate-500 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Privacy Banner */}
                <div className="bg-blue-500/5 border border-blue-500/10 rounded-2xl p-4 flex items-center gap-3">
                  <EyeOff className="text-blue-500/50 w-5 h-5 flex-shrink-0" />
                  <p className="text-blue-200/40 text-[10px] leading-relaxed uppercase font-black tracking-[0.1em]">
                    Sigilo Financeiro Ativo: O sistema oculta automaticamente banca e lucros nominais. Foco em performance técnica (R).
                  </p>
                </div>

                {loadingData ? (
                  <div className="flex flex-col items-center justify-center py-24 text-blue-400/50 gap-4">
                    <Loader2 className="w-10 h-10 animate-spin" />
                    <span className="text-xs font-bold uppercase tracking-[0.2em] italic">Auditando histórico de ordens...</span>
                  </div>
                ) : menteeSummary ? (
                  <div className="space-y-10">
                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <StatCard 
                        label="Assertividade" 
                        value={`${fmt(menteeSummary.win_rate)}%`} 
                        icon={Target} 
                        type={menteeSummary.win_rate >= 50 ? "positive" : "neutral"}
                        subValue={`${menteeSummary.total_trades} trades totais`}
                      />
                      <StatCard 
                        label="PnL Técnico" 
                        value={`${fmt(menteeSummary.total_r)}R`} 
                        icon={TrendingUp} 
                        type={menteeSummary.total_r >= 0 ? "positive" : "negative"}
                        subValue="Acumulado operacional"
                      />
                      <StatCard 
                        label="Expectativa" 
                        value={`${fmt(menteeSummary.expectancy, 2)}R`} 
                        icon={Zap} 
                        type={menteeSummary.expectancy > 0 ? "positive" : "negative"}
                        subValue="Retorno médio p/ trade"
                      />
                      <StatCard 
                        label="Profit Factor" 
                        value={fmt(menteeSummary.profit_factor, 2)} 
                        icon={Layers} 
                        type={menteeSummary.profit_factor >= 1.5 ? "positive" : "neutral"}
                        subValue="Índice de eficiência"
                      />
                    </div>

                    {/* Trades Table */}
                    <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
                      <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">
                        <h3 className="text-white font-bold uppercase tracking-widest text-xs flex items-center gap-2">
                          <History className="w-4 h-4 text-blue-400" /> Registro de Operações
                        </h3>
                        <div className="flex items-center gap-2">
                           <button className="p-1.5 hover:bg-white/5 rounded-lg text-slate-500 transition-colors">
                              <Filter className="w-4 h-4" />
                           </button>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="bg-slate-950/50 border-b border-slate-800">
                              <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Data</th>
                              <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Ativo</th>
                              <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Direção</th>
                              <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Setup</th>
                              <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Resultado (R)</th>
                              <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Análise</th>
                              <th className="px-6 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest">Mídia</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/50">
                            {menteeTrades.map((trade) => (
                              <tr key={trade.id} className="hover:bg-white/5 transition-colors group">
                                <td className="px-6 py-4">
                                  <span className="text-xs font-bold text-slate-300">{trade.data}</span>
                                </td>
                                <td className="px-6 py-4">
                                  <span className="text-xs font-black text-white italic">{trade.ativo}</span>
                                </td>
                                <td className="px-6 py-4">
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase ${
                                    trade.tipo === 'Long' ? 'text-emerald-400 bg-emerald-400/10' : 'text-rose-400 bg-rose-400/10'
                                  }`}>
                                    {trade.tipo}
                                  </span>
                                </td>
                                <td className="px-6 py-4">
                                  <span className="text-xs text-slate-400 font-medium">{trade.setup || 'N/A'}</span>
                                </td>
                                <td className="px-6 py-4">
                                  <span className={`text-xs font-black italic ${
                                    (trade.resultado_r || 0) > 0 ? 'text-emerald-400' : 'text-rose-400'
                                  }`}>
                                    {fmt(trade.resultado_r, 2)}R
                                  </span>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex flex-col gap-0.5">
                                    <span className="text-[10px] text-slate-500 font-bold uppercase">{trade.erro_comum || 'Sem erros'}</span>
                                    <span className="text-[10px] text-slate-600">{trade.sessao}</span>
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    {trade.imagem_url ? (
                                      <a 
                                        href={trade.imagem_url} 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                        className="p-2 bg-blue-500/10 rounded-lg text-blue-400 hover:bg-blue-500 hover:text-white transition-all shadow-sm"
                                        title="Ver Print do Trade"
                                      >
                                        <ImageIcon className="w-4 h-4" />
                                      </a>
                                    ) : (
                                      <div className="p-2 bg-slate-800 rounded-lg text-slate-600 opacity-30">
                                        <ImageIcon className="w-4 h-4" />
                                      </div>
                                    )}
                                    <button className="text-slate-600 hover:text-white transition-colors">
                                       <ExternalLink className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      
                      {menteeTrades.length === 0 && (
                        <div className="p-20 text-center text-slate-600 italic text-sm">
                           Nenhuma operação registrada para este período.
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                   <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-3xl p-20 text-center">
                      <p className="text-slate-500 italic text-sm font-bold uppercase tracking-widest">Nenhum dado técnico disponível para este usuário.</p>
                   </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center bg-slate-900/30 border border-dashed border-slate-800 rounded-[3rem] p-24 text-slate-700">
                 <div className="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center mb-6 border border-slate-800/50">
                    <Search className="w-10 h-10 opacity-20" />
                 </div>
                 <h3 className="text-xl font-black italic uppercase tracking-[0.2em] opacity-30">Terminal de Auditoria</h3>
                 <p className="text-xs font-bold uppercase tracking-widest mt-2 opacity-20">Selecione um mentorado na lista lateral</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Community Tab Placeholder */
        <div className="min-h-[50vh] flex flex-col items-center justify-center bg-slate-900 border border-slate-800 rounded-[3rem] p-20">
           <BarChart3 className="w-20 h-20 text-blue-500/20 mb-6" />
           <h3 className="text-2xl font-black text-white italic uppercase tracking-tighter">Big Data Comunidade</h3>
           <p className="text-slate-500 font-bold text-xs uppercase tracking-widest mt-2 max-w-md text-center leading-relaxed">
             Módulo em desenvolvimento. Aqui você verá métricas agregadas de todos os alunos, permitindo identificar padrões de erros coletivos e eficiência da técnica TT.
           </p>
           <div className="mt-8 flex gap-3">
              <div className="px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 text-[10px] font-black uppercase tracking-widest">Em Breve v2.1</div>
           </div>
        </div>
      )}
    </div>
  );
};

export default MentoriaPage;
