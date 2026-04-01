import { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { useUI } from '../contexts/UIContext';
import NeonStatCard from '../components/Dashboard/NeonStatCard';
import EquityChart from '../components/Dashboard/EquityChart';
import TradesTable from '../components/Dashboard/TradesTable';
import PerformanceHeatmap from '../components/Dashboard/PerformanceHeatmap';
import { 
  PieChart as RechartsPieChart, 
  Pie, 
  Cell, 
  Tooltip as ReTooltip, 
  ResponsiveContainer,
  Legend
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
  AlertCircle

} from 'lucide-react';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const DashboardPage = () => {
  const { user, token } = useAuth();
  const { activeAccountId } = useUI();
  const [loading, setLoading] = useState(true);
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
      
      const params: any = {};
      if (activeAccountId) params.sub_account_id = activeAccountId;
      if (filters.startDate) params.start_date = filters.startDate;
      if (filters.endDate) params.end_date = filters.endDate;

      const [summaryRes, analyticsRes, tradesRes, curveRes] = await Promise.all([
        axios.get('http://localhost:8000/api/v1/dashboard/summary', { headers, params }),
        axios.get('http://localhost:8000/api/v1/dashboard/analytics', { headers, params }),
        axios.get('http://localhost:8000/api/v1/dashboard/trades', { headers, params: { ...params, limit: 10 } }),
        axios.get('http://localhost:8000/api/v1/dashboard/equity-curve', { headers, params })
      ]);

      setData({
        summary: summaryRes.data,
        analytics: analyticsRes.data,
        trades: tradesRes.data || [],
        equityCurve: curveRes.data || []
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, [user, token, activeAccountId, filters]);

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
    pnl: point.acumulado // Usando acumulado para a cor ou poderíamos mapear o individual se tivéssemos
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
            onClick={() => setFilters({startDate: '', endDate: '', setup: ''})}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-400 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all"
          >
            Limpar
          </button>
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
          value={`${fmt(data.summary?.total_r)}R`} 
          icon={TrendingUp} 
          type={(data.summary?.total_r ?? 0) >= 0 ? 'positive' : 'negative'}
          subValue="Resultado técnico total"
        />
        <NeonStatCard 
          label="Expectativa" 
          value={`${fmt(data.summary?.expectancy, 2)}R`} 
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
              <h4 className="text-emerald-400 font-black italic uppercase text-sm tracking-widest">Meta 2.0 (Próximos 10)</h4>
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
              <h4 className="text-blue-400 font-black italic uppercase text-sm tracking-widest">Meta 2.0 (Próximos 50)</h4>
              <p className="text-gray-400 text-xs">R necessário p/ manutenção</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-3xl font-black text-white italic">{fmt(data.summary?.meta_2_0?.next_50, 2)} R</span>
          </div>
        </div>
      </div>

      {/* Performance Heatmap */}
      <div className="mb-10">
        <PerformanceHeatmap data={heatmapData} />
      </div>

      {/* Charts & Tables */}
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
           <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 h-full shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2 italic">
                <ArrowDownCircle className="w-5 h-5 text-emerald-400" /> Últimas Operações
              </h3>
              <TradesTable trades={data.trades || []} />
           </div>
        </div>
      </div>

      {/* Qualitative Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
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
    </div>
  );
};

export default DashboardPage;
