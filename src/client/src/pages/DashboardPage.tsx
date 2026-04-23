import { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { useAccounts } from '../contexts/AccountContext';
import NeonStatCard from '../components/Dashboard/NeonStatCard';
import EquityChart from '../components/Dashboard/EquityChart';
import TradeGallery from '../components/Dashboard/TradeGallery';
import { useTrades } from '../hooks/useTrades';
import { 
  PieChart as RechartsPieChart, 
  Pie, 
  Cell, 
  Tooltip as ReTooltip, 
  ResponsiveContainer,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { 
  Loader2, 
  LayoutDashboard, 
  TrendingUp, 
  Target, 
  Zap, 
  ArrowDownCircle, 
  Layers,
  Calendar,
  AlertCircle,
  BookOpen,
  Bot
} from 'lucide-react';

const COLORS = ['#39ff14', '#3b82f6', '#f59e0b', '#ff4040', '#8b5cf6', '#ec4899'];

const DashboardPage = () => {
  const { user, token } = useAuth();
  const { activeAccountId } = useAccounts();
  const { trades: liveTrades } = useTrades();
  const [loading, setLoading] = useState(true);
  const [useR, setUseR] = useState<boolean>(true);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    setup: ''
  });
  
  const [data, setData] = useState<any>({
    summary: {
      win_rate: 0,
      profit_factor: 0,
      expectancy: 0,
      max_drawdown: 0,
      total_trades: 0,
      avg_r: 0,
      total_r: 0,
      liquid_win_rate: 0,
      meta_2_0: { next_10: 0, next_50: 0 }
    },
    analytics: {
      by_asset: [],
      by_day: [],
      by_setup: [],
      errors_freq: [],
      stops_freq: []
    },
    trades: [],
    equityCurve: []
  });

  const fetchData = useCallback(async () => {
    if (!user || !token) return;
    
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };
      
      const params: any = { use_r: useR };
      if (activeAccountId) params.sub_account_id = activeAccountId;
      if (filters.startDate) params.start_date = filters.startDate;
      if (filters.endDate) params.end_date = filters.endDate;

      const [summaryRes, analyticsRes, tradesRes, curveRes] = await Promise.all([
        axios.get('http://localhost:8000/api/v1/dashboard/summary', { headers, params }),
        axios.get('http://localhost:8000/api/v1/dashboard/analytics', { headers, params }),
        axios.get('http://localhost:8000/api/v1/dashboard/trades', { headers, params: { ...params, limit: 12 } }),
        axios.get('http://localhost:8000/api/v1/dashboard/equity-curve', { headers, params })
      ]);

      setData((prev: any) => ({
        ...prev,
        summary: summaryRes.data,
        analytics: analyticsRes.data,
        trades: tradesRes.data || [],
        equityCurve: curveRes.data || []
      }));
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, [user, token, activeAccountId, filters, useR]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const fmt = (val: any, decimals: number = 1) => {
    if (val === undefined || val === null || isNaN(val)) return "0.0";
    return Number(val).toFixed(decimals);
  };

  if (loading && !data.trades.length) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-emerald-400 gap-4">
        <Loader2 className="w-12 h-12 animate-spin" />
        <span className="text-xl font-black italic uppercase tracking-widest animate-pulse">
          Auditando Terminal...
        </span>
      </div>
    );
  }

  // Prepara dados para o heatmap
  const heatmapData = data.equityCurve.map((point: any) => ({
    date: point.data.split('T')[0],
    count: 1,
    pnl: point.acumulado
  }));

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 animate-in fade-in duration-700 pb-20">
      {/* Header & Filters */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 rounded-2xl">
            <LayoutDashboard className="w-8 h-8 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white uppercase tracking-tighter italic leading-none">Terminal de Performance</h1>
            <p className="text-gray-500 font-medium mt-1">Visão analítica profunda das suas métricas operacionais.</p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center gap-4">
          <div className="flex items-center bg-[#12151b] p-1 border border-white/10 rounded-2xl">
            <button 
              onClick={() => setUseR(true)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${useR ? 'bg-emerald-500 text-dark shadow-emerald-500/20' : 'text-gray-500 hover:text-white'}`}
            >
              Acumulado em R
            </button>
            <button 
              onClick={() => setUseR(false)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${!useR ? 'bg-emerald-500 text-dark shadow-emerald-500/20' : 'text-gray-500 hover:text-white'}`}
            >
              Acumulado em USD
            </button>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 bg-white/5 p-2 rounded-2xl border border-white/5">
            <div className="flex items-center gap-2 px-3 border-r border-white/10">
              <Calendar className="w-4 h-4 text-gray-500" />
              <input 
                type="date" 
                value={filters.startDate}
                onChange={(e) => setFilters(f => ({...f, startDate: e.target.value}))}
                className="bg-transparent text-xs text-white focus:outline-none"
              />
              <span className="text-gray-600">até</span>
              <input 
                type="date" 
                value={filters.endDate}
                onChange={(e) => setFilters(f => ({...f, endDate: e.target.value}))}
                className="bg-transparent text-xs text-white focus:outline-none"
              />
            </div>
            <button 
              onClick={() => {
                const now = new Date();
                const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
                const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
                setFilters({startDate: startOfMonth, endDate: endOfMonth, setup: ''});
              }}
              className="px-3 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all"
            >
              Mês Base
            </button>
            <button 
              onClick={() => setFilters({startDate: '', endDate: '', setup: ''})}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-400 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all"
            >
              Limpar
            </button>
          </div>
        </div>
      </div>

      {/* Primary Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <NeonStatCard 
          label="Win Rate" 
          value={`${fmt(data.summary?.win_rate)}%`} 
          icon={Target} 
          type={(data.summary?.win_rate ?? 0) >= 50 ? 'positive' : 'negative'}
          subValue={`Liquid WR: ${fmt(data.summary?.liquid_win_rate)}%`}
        />
        <NeonStatCard 
          label="Lucro Acumulado" 
          value={`${useR ? '' : '$'}${fmt(data.summary?.total_r)}${useR ? 'R' : ''}`} 
          icon={TrendingUp} 
          type={(data.summary?.total_r ?? 0) >= 0 ? 'positive' : 'negative'}
          subValue="Resultado técnico total"
        />
        <NeonStatCard 
          label={`Expectativa Matemática${useR ? ' (R)' : ' (USD)'}`} 
          value={`${useR ? '' : '$'}${fmt(data.summary?.expectancy, 2)}${useR ? 'R' : ''}`} 
          icon={Zap} 
          type={(data.summary?.expectancy ?? 0) >= 1 ? 'positive' : 'negative'}
          subValue="Retorno médio por trade"
        />
        <NeonStatCard 
          label="Profit Factor" 
          value={fmt(data.summary?.profit_factor, 2)} 
          icon={Layers} 
          type={(data.summary?.profit_factor ?? 0) >= 2 ? 'positive' : 'negative'}
          subValue="Eficiência de ganhos"
        />
      </div>

      {/* Meta 2.0 Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        <div className="bg-gradient-to-r from-emerald-500/10 to-transparent border border-emerald-500/20 rounded-3xl p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Zap className="text-dark w-6 h-6" />
            </div>
            <div>
              <h4 className="text-emerald-400 font-black italic uppercase text-sm tracking-widest">Meta 2.0 Evolution (Próx. 10)</h4>
              <p className="text-gray-400 text-xs">R necessário p/ atingir média 2.0</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-3xl font-black text-white italic">{fmt(data.summary?.meta_2_0?.next_10, 2)} R</span>
          </div>
        </div>
        <div className="bg-gradient-to-r from-blue-500/10 to-transparent border border-blue-500/20 rounded-3xl p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Zap className="text-white w-6 h-6" />
            </div>
            <div>
              <h4 className="text-blue-400 font-black italic uppercase text-sm tracking-widest">Meta 2.0 Evolution (Próx. 50)</h4>
              <p className="text-gray-400 text-xs">R necessário p/ manutenção</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-3xl font-black text-white italic">{fmt(data.summary?.meta_2_0?.next_50, 2)} R</span>
          </div>
        </div>
      </div>

      {/* Curva de Capital (L) & Performance por Setup (R) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        <div className="lg:col-span-2">
           <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 h-full shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2 italic">
                <TrendingUp className="w-5 h-5 text-emerald-400" /> Curva de Capital (R)
              </h3>
              <EquityChart data={data.equityCurve} />
           </div>
        </div>
        <div className="lg:col-span-1">
           <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 h-full shadow-xl">
              <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wider flex items-center gap-2 italic">
                 <Layers className="w-5 h-5 text-blue-400" /> Setups
              </h3>
              <div className="h-[300px]">
                {data.analytics.by_setup.length > 0 ? (
                   <ResponsiveContainer width="100%" height="100%">
                     <BarChart data={data.analytics.by_setup} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                       <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                       <XAxis dataKey="setup" stroke="#718096" fontSize={10} tickLine={false} axisLine={false} />
                       <YAxis stroke="#718096" fontSize={10} tickLine={false} axisLine={false} />
                       <ReTooltip 
                         cursor={{fill: '#ffffff05'}}
                         contentStyle={{ backgroundColor: '#1a1e23', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                         itemStyle={{ color: '#fff', fontSize: '12px' }}
                       />
                       <Bar dataKey="resultado_r" fill="#3b82f6" radius={[4, 4, 0, 0]} name={`Resultado (${useR ? 'R' : 'USD'})`} />
                     </BarChart>
                   </ResponsiveContainer>
                ) : (
                   <div className="h-full flex items-center justify-center text-gray-600 text-sm italic">Sem dados de Setups</div>
                )}
              </div>
           </div>
        </div>
      </div>

      {/* Performance Heatmap */}
      {/* <div className="mb-10">
        <PerformanceHeatmap data={heatmapData} />
      </div> */}

      <div className="mb-10">
        <hr className="border-white/5 border-t-2" />
        <h2 className="text-2xl font-black text-white mt-8 mb-6 italic uppercase tracking-widest text-center">Erros, Ações e Stops</h2>
      </div>

      {/* Qualitative Analytics Section (Errors & Stops) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Error Chart */}
        <div className="bg-white/5 border border-white/5 rounded-3xl p-8 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-8">
            <AlertCircle className="text-red-400 w-5 h-5" />
            <h3 className="text-lg font-bold text-white uppercase tracking-widest italic">Análise de Erros Comuns</h3>
          </div>
          {data.analytics.errors_freq.length > 0 ? (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={data.analytics.errors_freq}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {data.analytics.errors_freq.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <ReTooltip 
                    contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff', fontSize: '12px' }}
                  />
                  <Legend verticalAlign="bottom" height={36}/>
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-600 text-sm italic">
              Nenhum erro registrado no período.
            </div>
          )}
        </div>

        {/* Stops Reasons Chart */}
        <div className="bg-white/5 border border-white/5 rounded-3xl p-8 backdrop-blur-sm">
          <div className="flex items-center gap-3 mb-8">
            <Target className="text-emerald-400 w-5 h-5" />
            <h3 className="text-lg font-bold text-white uppercase tracking-widest italic">Motivos de Stop</h3>
          </div>
          {data.analytics.stops_freq.length > 0 ? (
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={data.analytics.stops_freq}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {data.analytics.stops_freq.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                    ))}
                  </Pie>
                  <ReTooltip 
                    contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff', fontSize: '12px' }}
                  />
                  <Legend verticalAlign="bottom" height={36}/>
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-gray-600 text-sm italic">
              Dados insuficientes para análise de stops.
            </div>
          )}
        </div>
      </div>

      {/* Ações Corretivas Pendentes */}
      <div className="mb-8 bg-white/5 border border-white/5 rounded-3xl p-8 backdrop-blur-sm">
        <div className="flex items-center gap-3 mb-8">
          <AlertCircle className="text-amber-400 w-6 h-6" />
          <h3 className="text-xl font-bold text-white uppercase tracking-widest italic">Ações Corretivas Pendentes</h3>
        </div>
        <div className="space-y-4">
          {liveTrades?.filter((t: any) => t.acao && t.acao !== "OK" && !t.acao_concluida).length > 0 ? (
            liveTrades.filter((t: any) => t.acao && t.acao !== "OK" && !t.acao_concluida).map((trade: any) => (
              <div key={trade.id} className="flex items-center justify-between p-4 bg-[#0e1117] border border-white/5 rounded-2xl">
                <div>
                   <span className="text-xs font-bold text-gray-500 uppercase tracking-widest block mb-1">
                     {new Date(trade.data).toLocaleDateString('pt-BR')} • {trade.ativo}
                   </span>
                   <span className="text-sm font-bold text-amber-400">{trade.acao}</span>
                </div>
                <button
                  onClick={async () => {
                    if(!window.confirm("Marcar ação corretiva como concluída?")) return;
                    try {
                      await axios.put(`http://localhost:8000/api/v1/trades/${trade.id}`, { acao_concluida: 1 }, {
                        headers: { Authorization: `Bearer ${token}` }
                      });
                      fetchData();
                    } catch (e) {
                      console.error("Erro ao marcar acao como concluida", e);
                    }
                  }}
                  className="px-4 py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-emerald-500/20 transition-all"
                >
                  Concluir
                </button>
              </div>
            ))
          ) : (
             <div className="text-gray-500 italic text-sm font-medium">Tudo limpo! Nenhuma penalidade ou ação corretiva pendente no momento.</div>
          )}
        </div>
      </div>

      {/* Diário de Lições Recentes */}
      <div className="mb-10 bg-white/5 border border-white/5 rounded-3xl p-8 backdrop-blur-sm">
        <div className="flex items-center gap-3 mb-8">
          <BookOpen className="text-blue-400 w-6 h-6" />
          <h3 className="text-xl font-bold text-white uppercase tracking-widest italic">Diário de Lições Recentes</h3>
        </div>
        <div className="space-y-6">
          {liveTrades?.filter((t: any) => t.licao_do_dia && t.licao_do_dia.trim() !== "").length > 0 ? (
            liveTrades.filter((t: any) => t.licao_do_dia && t.licao_do_dia.trim() !== "").slice(0, 5).map((trade: any) => (
              <div key={`lesson-${trade.id}`} className="flex flex-col p-6 bg-[#0e1117] border border-white/5 rounded-2xl gap-4 group hover:border-blue-500/20 transition-all">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 mt-1 uppercase text-blue-400 font-bold border border-blue-500/20">
                     L
                  </div>
                  <div className="flex-1">
                     <span className="text-xs font-bold text-gray-500 uppercase tracking-widest block mb-2">
                       {new Date(trade.data).toLocaleDateString('pt-BR')} • {trade.ativo}
                     </span>
                     <p className="text-sm font-medium text-gray-300 italic">"{trade.licao_do_dia}"</p>
                  </div>
                </div>

                {trade.mentor_feedback && (
                  <div className="flex items-start gap-4 ml-8 mt-2">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center flex-shrink-0 mt-1">
                       <Bot className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="flex-1 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-4">
                       <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest block mb-2">Feedback do Mentor IA</span>
                       <p className="text-xs font-medium text-gray-300 leading-relaxed">{trade.mentor_feedback}</p>
                    </div>
                  </div>
                )}
                {!trade.mentor_feedback && (
                  <div className="ml-14 mt-2">
                     <span className="text-[10px] text-gray-600 font-medium italic">Vá até o painel do Mentor para processar esta lição com a IA.</span>
                  </div>
                )}
              </div>
            ))
          ) : (
             <div className="text-gray-500 italic text-sm font-medium border-2 border-dashed border-white/5 p-8 rounded-2xl text-center">
                 Nenhuma lição registrada ainda. Que tal anotar seu maior aprendizado no próximo trade?
             </div>
          )}
        </div>
      </div>

      <div className="mb-10">
        <hr className="border-white/5 border-t-2" />
        <h2 className="text-2xl font-black text-white mt-8 mb-6 italic uppercase tracking-widest text-center">Performance por Dias e Ativos</h2>
      </div>

      {/* Dias e Ativos Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-xl">
           <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wider flex items-center gap-2 italic">
              <Calendar className="w-5 h-5 text-purple-400" /> Por Dia da Semana
           </h3>
           <div className="h-[300px]">
             {data.analytics.by_day.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.analytics.by_day} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="dia_semana_pt" stroke="#718096" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#718096" fontSize={10} tickLine={false} axisLine={false} />
                    <ReTooltip 
                      cursor={{fill: '#ffffff05'}}
                      contentStyle={{ backgroundColor: '#1a1e23', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                      itemStyle={{ color: '#fff', fontSize: '12px' }}
                    />
                    <Bar dataKey="resultado_r" name={`Resultado (${useR ? 'R' : 'USD'})`} radius={[4, 4, 0, 0]}>
                       {data.analytics.by_day.map((entry: any, index: number) => (
                           <Cell key={`cell-${index}`} fill={(entry.resultado_r as number) >= 0 ? '#39ff14' : '#ff4040'} />
                       ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
             ) : (
                <div className="h-full flex items-center justify-center text-gray-600 text-sm italic">Sem dados por Dia</div>
             )}
           </div>
        </div>

        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-xl">
           <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wider flex items-center gap-2 italic">
              <TrendingUp className="w-5 h-5 text-emerald-400" /> Ativos Mais Lucrativos
           </h3>
           <div className="h-[300px]">
             {data.analytics.by_asset.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.analytics.by_asset.slice(0, 7)} layout="vertical" margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                    <XAxis type="number" stroke="#718096" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis dataKey="ativo" type="category" stroke="#718096" fontSize={10} tickLine={false} axisLine={false} />
                    <ReTooltip 
                      cursor={{fill: '#ffffff05'}}
                      contentStyle={{ backgroundColor: '#1a1e23', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                      itemStyle={{ color: '#fff', fontSize: '12px' }}
                    />
                    <Bar dataKey="resultado_r" fill="#39ff14" radius={[0, 4, 4, 0]} name={`Resultado (${useR ? 'R' : 'USD'})`} />
                  </BarChart>
                </ResponsiveContainer>
             ) : (
                <div className="h-full flex items-center justify-center text-gray-600 text-sm italic">Sem dados de Ativos</div>
             )}
           </div>
        </div>
      </div>

      <div className="mb-10">
        <hr className="border-white/5 border-t-2" />
      </div>

      {/* Galeria de Trades Em Largura Total */}
      <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-2xl mb-10 w-full">
         <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2 italic">
            <ArrowDownCircle className="w-5 h-5 text-emerald-400" /> Galeria de Operações do Período
         </h3>
          <TradeGallery trades={data.trades || []} useR={useR} />
      </div>

    </div>
  );
};

export default DashboardPage;
