import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Calendar, 
  Filter, 
  PieChart as PieIcon, 
  Activity, 
  ArrowUpCircle, 
  ArrowDownCircle, 
  AlertCircle,
  FileText,
  Bot,
  Loader2,
  ChevronRight,
  Maximize2,
  BookOpen,
  Info,
  Smile,
  BarChart3,
  Flame,
  CheckCircle2,
  ChevronLeft,
} from 'lucide-react';
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { ptBR } from 'date-fns/locale';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as ReTooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  Cell, 
  PieChart as RechartsPieChart, 
  Pie, 
  Legend
} from 'recharts';
import api from '../services/api';
import StatCard from '../components/Dashboard/StatCard';
import ProfessionalCalendar from '../components/Dashboard/ProfessionalCalendar';
import TradeGallery from '../components/Dashboard/TradeGallery';
import { useAccounts } from '../contexts/AccountContext';

const PIE_COLORS = ['#60B4FF', '#8884d8', '#82ca9d', '#ffbb28', '#ff8042', '#a4de6c'];

const DashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useR, setUseR] = useState(true);
  const [dateRange, setDateRange] = useState('Padrão');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [requestingAi, setRequestingAi] = useState(false);
  const [mentorLoading, setMentorLoading] = useState<string | null>(null);
  const [lessonPage, setLessonPage] = useState(0);
  const lessonsPerPage = 8;

  const { activeAccountId } = useAccounts();

  const filteredTrades = useMemo(() => {
    if (!data?.trades) return [];
    if (!selectedDate) return data.trades;
    return data.trades.filter((t: any) => t.data && t.data.startsWith(selectedDate));
  }, [data?.trades, selectedDate]);

  const fetchDashboardData = async () => {
    if (!activeAccountId) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    try {
      let start_date = "";
      let end_date = "";

      if (dateRange === 'Mensal') {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        start_date = start.toISOString().split('T')[0];
        end_date = end.toISOString().split('T')[0];
      } else if (dateRange === 'Personalizado') {
        start_date = customStart;
        end_date = customEnd;
      }

      const params = `use_r=${useR}&sub_account_id=${activeAccountId}&start_date=${start_date}&end_date=${end_date}`;
      
      const [summaryRes, analyticsRes, tradesRes] = await Promise.all([
        api.get(`/dashboard/summary?${params}`),
        api.get(`/dashboard/analytics?${params}`),
        api.get(`/dashboard/trades?${params}&limit=100`)
      ]);

      setData({
        summary: summaryRes.data || {},
        analytics: analyticsRes.data || {},
        trades: tradesRes.data || [],
        equityCurve: analyticsRes.data?.equity_curve || []
      });
      setError(null);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError("Falha ao carregar dados do terminal.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [useR, dateRange, activeAccountId, customStart, customEnd]);

  const handleConcluirAcao = async (tradeId: string) => {
    try {
      await api.post(`/trades/${tradeId}/concluir-acao`);
      setData((prev: any) => ({
        ...prev,
        trades: prev.trades.map((t: any) => t.id === tradeId ? { ...t, acao_concluida: 1 } : t)
      }));
    } catch (err) {
      console.error("Erro ao concluir ação:", err);
    }
  };

  const handleExportPdf = async () => {
    try {
      setLoading(true);
      const response = await api.get('/dashboard/report/pdf', { 
        params: { sub_account_id: activeAccountId, use_r: useR },
        responseType: 'blob' 
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Relatorio_TT_${new Date().toISOString().split('T')[0]}.pdf`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Erro ao exportar PDF:", err);
      alert("Erro ao gerar PDF. Verifique sua conexão.");
    } finally {
      setLoading(false);
    }
  };

  const handleAiInsights = async () => {
    setRequestingAi(true);
    try {
      const res = await api.post(`/dashboard/report/ai-insights`, {
        sub_account_id: activeAccountId,
        use_r: useR
      });
      alert("IA Insights: " + (res.data.insight || "Análise concluída. Verifique seu Diário."));
    } catch (err) {
      console.error("Erro ao buscar insights IA:", err);
    } finally {
      setRequestingAi(false);
    }
  };

  const fmt = (val: any, decimals = 2) => {
    if (val === null || val === undefined || isNaN(val)) return "0.00";
    return Number(val).toFixed(decimals);
  };

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] gap-4">
        <Loader2 className="w-12 h-12 text-[#60B4FF] animate-spin" />
        <p className="text-gray-500 font-black uppercase tracking-[0.3em] animate-pulse">Auditando Terminal...</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-[1600px] mx-auto animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
             <div className="h-8 w-1.5 bg-[#60B4FF] rounded-full" />
             <h1 className="text-4xl font-black text-white uppercase tracking-tighter italic">Trading Terminal</h1>
          </div>
          <p className="text-gray-500 font-bold uppercase tracking-widest text-[10px] ml-5">Institutional Grade Performance Analysis</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 bg-[#161b22] p-2 rounded-2xl border border-white/5 shadow-2xl">
          <div className="flex bg-[#0e1117] rounded-xl p-1 border border-white/5">
            {['Padrão', 'Mensal', 'Personalizado'].map(mode => (
              <button
                key={mode}
                onClick={() => setDateRange(mode)}
                className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${dateRange === mode ? 'bg-[#60B4FF] text-dark shadow-lg' : 'text-gray-500 hover:text-white'}`}
              >
                {mode}
              </button>
            ))}
          </div>

          {dateRange === 'Personalizado' && (
            <div className="flex items-center gap-2 px-4 py-1.5 bg-[#0e1117] rounded-xl border border-white/5 animate-in slide-in-from-right duration-300">
              <DatePicker
                selectsRange={true}
                startDate={customStart ? new Date(customStart + 'T12:00:00') : null}
                endDate={customEnd ? new Date(customEnd + 'T12:00:00') : null}
                onChange={(update: [Date | null, Date | null]) => {
                  const [start, end] = update;
                  setCustomStart(start ? start.toISOString().split('T')[0] : '');
                  setCustomEnd(end ? end.toISOString().split('T')[0] : '');
                }}
                locale={ptBR}
                dateFormat="dd/MM/yyyy"
                placeholderText="Selecionar Período"
                className="bg-transparent border-none text-[10px] font-black text-[#60B4FF] focus:ring-0 uppercase cursor-pointer w-44"
              />
            </div>
          )}
          
          <button 
            onClick={() => setUseR(!useR)}
            className="flex items-center gap-2 px-4 py-2 bg-[#0e1117] rounded-xl border border-white/5 text-[10px] font-black uppercase tracking-widest text-[#60B4FF] hover:bg-white/5 transition-all"
          >
            {useR ? 'Visualizando em R' : 'Visualizando em $'}
          </button>
        </div>
      </div>

      {/* 1. Summary Cards (Métricas principais) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <StatCard 
          label="Total Acumulado" 
          value={`${useR ? '' : '$'}${fmt(data?.summary?.total_r, 1)}${useR ? 'R' : ''}`}
          icon={TrendingUp}
          type="positive"
          subValue="Resultado Líquido"
        />
        <StatCard 
          label="Win Rate" 
          value={`${fmt(data?.summary?.win_rate, 1)}%`}
          icon={Activity}
          type="neutral"
          subValue={`${data?.summary?.total_trades || 0} Operações Totais`}
        />
        <StatCard 
          label="Expectativa" 
          value={`${fmt(data?.summary?.expectancy, 2)}R`}
          icon={Target}
          type="neutral"
          subValue="Por Operação"
        />
        <StatCard 
          label="Fator de Lucro (PF)" 
          value={fmt(data?.summary?.profit_factor, 2)}
          icon={TrendingUp}
          type="positive"
          subValue="Ratio Ganhos / Perdas"
        />
      </div>

      {/* 2. Process Metrics (MFE/MAE/Sentimento/Checklist) */}
      <div className="bg-[#161b22] border border-white/5 rounded-3xl p-8 mb-10 shadow-xl">
        <h3 className="text-xl font-black text-white mb-10 uppercase tracking-widest italic flex items-center gap-2">
          <Activity className="w-6 h-6 text-[#60B4FF]" /> Métricas de Processo e Risco
        </h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#0e1117] border border-white/5 rounded-2xl p-6">
                <h4 className="text-gray-500 font-bold uppercase text-[10px] tracking-widest mb-4">MFE Vencedores</h4>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-[10px] text-gray-600 font-bold uppercase">MFE Médio</p>
                    <p className="text-2xl font-black text-white">{fmt(data?.summary?.avg_mfe_winners, 1)}R</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-gray-600 font-bold uppercase">RR Médio</p>
                    <p className="text-2xl font-black text-[#60B4FF]">{fmt(data?.summary?.avg_r_winners, 1)}R</p>
                  </div>
                </div>
              </div>

              <div className="bg-[#0e1117] border border-white/5 rounded-2xl p-6">
                <h4 className="text-gray-500 font-bold uppercase text-[10px] tracking-widest mb-4">MFE Perdedores</h4>
                <p className="text-[10px] text-gray-600 font-bold uppercase">MFE Médio</p>
                <p className="text-2xl font-black text-white">{fmt(data?.summary?.avg_mfe_losers, 1)}R</p>
              </div>
            </div>

            <div className="bg-[#0e1117] border border-white/5 rounded-2xl p-6 relative group">
              <h4 className="text-gray-500 font-bold uppercase text-[10px] tracking-widest mb-4">MAE (Maximum Adverse Excursion)</h4>
              <p className="text-[10px] text-gray-600 font-bold uppercase">MAE Médio (Vencedores)</p>
              <p className="text-3xl font-black text-[#ff4040]">{fmt(data?.summary?.avg_mae_winners, 1)}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. EquityChart (Evolução do Capital) */}
      <div className="bg-[#161b22] border border-white/5 rounded-3xl p-8 mb-10 shadow-2xl">
        <h3 className="text-xl font-black text-white uppercase italic tracking-widest mb-8 flex items-center gap-2">
          <TrendingUp className="text-[#60B4FF] w-6 h-6" /> Evolução do Capital
        </h3>
        <div className="h-[480px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.equityCurve || []}>
              <defs>
                <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#60B4FF" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#60B4FF" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
              <XAxis dataKey="data" stroke="#4a5568" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke="#4a5568" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => `${val}R`} />
              <ReTooltip 
                contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                itemStyle={{ color: '#60B4FF', fontSize: '12px', fontWeight: 'bold' }}
              />
              <Area type="monotone" dataKey="acumulado" stroke="#60B4FF" strokeWidth={4} fillOpacity={1} fill="url(#colorEquity)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. Diagnostic Dashboard (Sentiment & Checklist) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        <div className="bg-[#0e1117] border border-slate-800/50 rounded-2xl p-8">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="flex-1">
              <h4 className="text-gray-500 font-bold uppercase text-[10px] tracking-widest mb-6 flex items-center gap-2">
                <Smile className="w-3 h-3 text-[#60B4FF]" /> Sentimento Operacional
              </h4>
              <div className="h-[350px]">
                {data?.analytics?.sentiment_dist?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie data={data?.analytics?.sentiment_dist} cx="40%" cy="50%" innerRadius={80} outerRadius={120} paddingAngle={5} dataKey="value">
                        {data?.analytics?.sentiment_dist.map((_: any, index: number) => ( <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} /> ))}
                      </Pie>
                      <ReTooltip 
                        contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '11px' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Legend layout="vertical" align="right" verticalAlign="middle" iconType="circle" wrapperStyle={{ fontSize: '11px', paddingLeft: '20px' }} />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                ) : <div className="h-full flex items-center justify-center text-gray-700 text-[10px] italic">Sem dados</div>}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#0e1117] border border-slate-800/50 rounded-2xl p-8">
          <h4 className="text-gray-500 font-bold uppercase text-[10px] tracking-widest mb-6 flex items-center gap-2">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Performance por Checklist (RR)
          </h4>
          <div className="h-[350px]">
            {data?.analytics?.checklist_pnl?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.analytics?.checklist_pnl} margin={{ bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                  <XAxis dataKey="score" stroke="#4a5568" fontSize={10} tickLine={false} axisLine={false} label={{ value: 'Score', position: 'bottom', offset: 0, fontSize: 10, fill: '#4a5568' }} />
                  <ReTooltip 
                    contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '11px' }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  />
                  <Bar dataKey="resultado_r" fill="#60B4FF" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="h-full flex items-center justify-center text-gray-700 text-[10px] italic">Nenhum dado de checklist encontrado</div>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <div className="bg-[#0e1117] border border-slate-800/50 rounded-2xl p-8 lg:col-span-1">
          <h4 className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mb-6">Erros Comuns</h4>
          <div className="h-[350px]">
            {data?.analytics?.errors_freq?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie data={data?.analytics?.errors_freq} dataKey="value" nameKey="name" innerRadius={70} outerRadius={100} paddingAngle={5}>
                    {data?.analytics?.errors_freq.map((_: any, index: number) => <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                  </Pie>
                  <ReTooltip 
                    contentStyle={{ backgroundColor: '#0e1117', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '10px' }}
                  />
                  <Legend layout="vertical" align="right" verticalAlign="middle" iconType="circle" wrapperStyle={{ fontSize: '9px', paddingLeft: '10px' }} />
                </RechartsPieChart>
              </ResponsiveContainer>
            ) : <div className="h-full flex items-center justify-center text-slate-700 text-[10px] italic">Nenhum erro</div>}
          </div>
        </div>

        <div className="bg-[#0e1117] border border-slate-800/50 rounded-2xl p-8 lg:col-span-1">
          <h4 className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mb-6">Motivos de Stop</h4>
          <div className="h-[350px]">
            {data?.analytics?.stops_freq?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie data={data?.analytics?.stops_freq} dataKey="value" nameKey="name" innerRadius={70} outerRadius={100} paddingAngle={5}>
                    {data?.analytics?.stops_freq.map((_: any, index: number) => <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                  </Pie>
                  <ReTooltip 
                    contentStyle={{ backgroundColor: '#0e1117', border: '1px solid #1e293b', borderRadius: '8px', fontSize: '10px' }}
                  />
                  <Legend layout="vertical" align="right" verticalAlign="middle" iconType="circle" wrapperStyle={{ fontSize: '9px', paddingLeft: '10px' }} />
                </RechartsPieChart>
              </ResponsiveContainer>
            ) : <div className="h-full flex items-center justify-center text-slate-700 text-[10px] italic">Sem dados</div>}
          </div>
        </div>

        <div className="bg-[#0e1117] border border-slate-800/50 rounded-2xl p-8 lg:col-span-1">
          <h4 className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mb-6 flex justify-between">
            Ações Pendentes <span className="text-rose-500">{data?.trades?.filter((t: any) => t.acao && (!t.acao_concluida || Number(t.acao_concluida) === 0)).length}</span>
          </h4>
          <div className="space-y-3 h-[350px] overflow-y-auto pr-2 custom-scrollbar">
              {data?.trades?.filter((t: any) => t.acao && (!t.acao_concluida || Number(t.acao_concluida) === 0)).length > 0 ? (
                data.trades.filter((t: any) => t.acao && (!t.acao_concluida || Number(t.acao_concluida) === 0)).map((trade: any) => (
                  <div key={`action-${trade.id}`} className="flex items-start gap-3 p-3 bg-slate-900/40 rounded-xl border border-slate-800/50">
                    <button onClick={() => handleConcluirAcao(trade.id)} className="mt-1 w-4 h-4 rounded border border-slate-700 hover:bg-[#60B4FF] transition-all" />
                    <div>
                      <p className="text-[10px] text-slate-200 leading-relaxed">{trade.acao}</p>
                      <span className="text-[8px] text-slate-500 font-black uppercase mt-1 block">{trade.ativo} • {new Date(trade.data).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-700 gap-3 opacity-30">
                  <CheckCircle2 size={24} />
                  <p className="text-[9px] uppercase font-bold tracking-widest">Tudo em dia</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. LessonsJournal (Com paginação interna a cada 8 itens) */}
      <div className="bg-[#161b22] border border-slate-800 rounded-3xl p-8 mb-10 shadow-xl">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-black text-white uppercase tracking-widest italic">Diário de Lições</h3>
          <div className="flex items-center gap-3">
             <button onClick={() => setLessonPage(Math.max(0, lessonPage - 1))} disabled={lessonPage === 0} className="p-1 bg-[#0e1117] rounded border border-slate-800 text-slate-500 hover:text-white disabled:opacity-20"><ChevronLeft size={16} /></button>
             <span className="text-[10px] font-mono text-[#60B4FF]">{lessonPage + 1}</span>
             <button 
                onClick={() => setLessonPage(lessonPage + 1)} 
                disabled={(lessonPage + 1) * lessonsPerPage >= (data?.trades?.filter((t: any) => t.licao_do_dia && t.licao_do_dia.trim() !== "").length || 0)}
                className="p-1 bg-[#0e1117] rounded border border-slate-800 text-slate-500 hover:text-white disabled:opacity-20"
             >
                <ChevronRight size={16} />
             </button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {data?.trades?.filter((t: any) => t.licao_do_dia && t.licao_do_dia.trim() !== "").length > 0 ? (
            data.trades.filter((t: any) => t.licao_do_dia && t.licao_do_dia.trim() !== "")
              .slice(lessonPage * lessonsPerPage, (lessonPage + 1) * lessonsPerPage)
              .map((trade: any) => (
                <div key={trade.id} className="p-5 bg-[#0e1117] border border-slate-800 rounded-2xl shadow-lg flex flex-col justify-between">
                   <div>
                     <p className="text-xs text-slate-300 italic mb-6 leading-relaxed">"{trade.licao_do_dia}"</p>
                   </div>
                   <div className="space-y-4">
                     <button className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 text-[9px] font-black uppercase tracking-widest text-[#60B4FF] transition-all group">
                        <Bot className="w-3 h-3 group-hover:scale-110 transition-transform" /> Sugestão do Mentor
                     </button>
                     <div className="flex justify-between text-[8px] font-black uppercase text-slate-500 border-t border-slate-800 pt-3">
                        <span>{new Date(trade.data).toLocaleDateString()}</span>
                        <span className="text-[#60B4FF]">{trade.ativo}</span>
                     </div>
                   </div>
                </div>
              ))
          ) : <div className="col-span-full py-10 text-center text-slate-700 uppercase font-black text-[10px] border border-dashed border-slate-800 rounded-2xl">Aguardando reflexão...</div>}
        </div>
      </div>

      {/* 6. PerformanceCalendar (Mapa de performance profissional) */}
      <div className="mb-10">
        <ProfessionalCalendar 
          dailyPnl={data?.analytics?.daily_pnl || {}}
          onDateClick={setSelectedDate}
          selectedDate={selectedDate}
        />
      </div>

      {/* NEW: Performance por Dias e Ativos */}
      <div className="bg-[#161b22] border border-slate-800 rounded-3xl p-8 mb-10 shadow-xl">
        <h3 className="text-xl font-black text-white uppercase tracking-widest italic mb-10">Performance por Dias e Ativos</h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-[#0e1117] border border-slate-800/50 rounded-2xl p-8">
            <h4 className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mb-6">Performance por Dia</h4>
            <div className="h-[500px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.analytics?.by_day || []} margin={{ bottom: 40 }}>
                  <XAxis dataKey="dia_semana_pt" stroke="#475569" fontSize={10} axisLine={false} tickLine={false} interval={0} angle={-45} textAnchor="end" height={70} />
                  <ReTooltip 
                    contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '11px' }}
                    itemStyle={{ color: '#fff' }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  />
                  <Bar dataKey="resultado_r">
                    {(data?.analytics?.by_day || []).map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.resultado_r >= 0 ? '#60B4FF' : '#f43f5e'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#0e1117] border border-slate-800/50 rounded-2xl p-8">
            <h4 className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mb-6">Performance por Sessão</h4>
            <div className="h-[500px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.analytics?.by_session || []} margin={{ bottom: 40 }}>
                  <XAxis dataKey="session" stroke="#475569" fontSize={10} axisLine={false} tickLine={false} interval={0} angle={-45} textAnchor="end" height={70} />
                  <ReTooltip 
                    contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '11px' }}
                    itemStyle={{ color: '#fff' }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  />
                  <Bar dataKey="resultado_r">
                    {(data?.analytics?.by_session || []).map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.resultado_r >= 0 ? '#60B4FF' : '#f43f5e'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#0e1117] border border-slate-800/50 rounded-2xl p-8">
            <h4 className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mb-6">Performance por Ativo</h4>
            <div className="h-[500px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.analytics?.by_asset?.slice(0, 10) || []} margin={{ bottom: 40 }}>
                  <XAxis dataKey="ativo" stroke="#475569" fontSize={10} axisLine={false} tickLine={false} interval={0} angle={-45} textAnchor="end" height={70} />
                  <ReTooltip 
                    contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '11px' }}
                    itemStyle={{ color: '#fff' }}
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                  />
                  <Bar dataKey="resultado_r">
                    {(data?.analytics?.by_asset?.slice(0, 10) || []).map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.resultado_r >= 0 ? '#60B4FF' : '#f43f5e'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* 7. TradeGallery (Accordion/Retractable) */}
      <div className="bg-[#0e1117] border border-slate-800 rounded-3xl p-8 shadow-2xl mb-10">
         <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider italic flex items-center gap-2">
            <ArrowDownCircle className="w-5 h-5 text-[#60B4FF]" /> Galeria de Operações
         </h3>
        <TradeGallery trades={filteredTrades || []} useR={useR} />
      </div>

      <div className="flex justify-center mt-10">
        <button onClick={handleExportPdf} className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white font-bold uppercase tracking-widest rounded-2xl border border-white/10 transition-all">📄 Gerar Relatório PDF Profissional</button>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.02); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.1); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default DashboardPage;
