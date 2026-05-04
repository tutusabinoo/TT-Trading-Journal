import { useState, useEffect } from 'react';

import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area
} from 'recharts';
import { 
  Wallet, 
  PieChart as PieIcon, 
  ArrowUpRight, 
  Coins,
  History,
  Info,
  Scale
} from 'lucide-react';

import StatCard from '../components/Dashboard/StatCard';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

const HodlerDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('ALL');

  const [snapshots, setSnapshots] = useState<any[]>([]);

  const getTimeRangeDays = (range: string) => {
    switch(range) {
      case '7D': return 7;
      case '30D': return 30;
      case '90D': return 90;
      case '1Y': return 365;
      case 'YTD': {
        const startOfYear = new Date(new Date().getFullYear(), 0, 1);
        const diff = new Date().getTime() - startOfYear.getTime();
        return Math.floor(diff / (1000 * 60 * 60 * 24));
      }
      default: return null;
    }
  };

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const days = getTimeRangeDays(timeRange);
      const [portfolioRes, snapshotsRes] = await Promise.all([
        api.get('/hodler/portfolio', { params: { days } }),
        api.get('/hodler/snapshots', { params: { days } })
      ]);
      setData(portfolioRes.data);
      setSnapshots(snapshotsRes.data);
    } catch (error) {
      console.error("Erro ao carregar portfolio:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user, timeRange]);

  if (loading && !data) return (
    <div className="flex h-[70vh] items-center justify-center">
       <div className="text-blue-400 font-bold animate-pulse uppercase tracking-widest italic flex flex-col items-center gap-4">
         <Wallet className="w-12 h-12" />
         Auditando Blockchain e Cotações e Tempo Real...
       </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20">
            <Wallet className="w-8 h-8 text-blue-400" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Portfolio Hodler</h1>
            <p className="text-gray-500 font-medium mt-1">Gestão estratégica de ativos.</p>
          </div>
        </div>

        {/* Filtro de Tempo */}
        <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 self-start md:self-center">
          {['7D', '30D', '90D', '1Y', 'YTD', 'ALL'].map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-4 py-2 rounded-lg text-[10px] font-black transition-all ${timeRange === range ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        <StatCard 
          label="Patrimônio Atual (USD)" 
          value={`$${(data?.patrimonio_atual_usd || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`} 
          icon={Coins} 
          type={(data?.total_pnl_usd || 0) >= 0 ? "positive" : "negative"}
          subValue={
            <div className="flex flex-col">
              <span>Investido Total: ${ (data?.total_invested || 0).toLocaleString(undefined, {maximumFractionDigits: 0}) }</span>
              <span className={(data?.total_pnl_usd || 0) >= 0 ? "text-emerald-400" : "text-rose-400"}>
                P/L Total: ${(data?.total_pnl_usd || 0).toLocaleString(undefined, {minimumFractionDigits: 2})} ({(data?.total_pnl_pct || 0).toFixed(2)}%)
              </span>
            </div>
          }
        />
        <StatCard 
          label={`Performance no Período (${timeRange})`} 
          value={`$${(data?.period_pnl_usd || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`} 
          icon={ArrowUpRight} 
          type={(data?.period_pnl_usd || 0) >= 0 ? "positive" : "negative"}
          subValue={
             <span className={(data?.period_pnl_usd || 0) >= 0 ? "text-emerald-400" : "text-rose-400"}>
                Variação: {(data?.period_pnl_pct || 0).toFixed(2)}%
             </span>
          }
        />
      </div>

      {/* Seção de Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
        {/* Distribuição de Patrimônio */}
        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-2xl">
          <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2 italic">
            <PieIcon className="w-4 h-4 text-blue-400" /> Distribuição por Ativo (%)
          </h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.distribution || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {(data?.distribution || []).map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                   itemStyle={{ color: '#fff', fontSize: '12px' }}
                   formatter={(value: any) => `$${Number(value || 0).toLocaleString()}`}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px', paddingTop: '20px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Rebalanceamento: Alvo vs Real (HORIZONTAL) */}
        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-2xl">
          <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2 italic">
            <Scale className="w-4 h-4 text-blue-400" /> Rebalanceamento (Alvo vs Real)
          </h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={data?.distribution || []} margin={{ left: 20, right: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" horizontal={false} />
                <XAxis type="number" stroke="#555" fontSize={10} tickLine={false} axisLine={false} unit="%" />
                <YAxis dataKey="name" type="category" stroke="#555" fontSize={10} tickLine={false} axisLine={false} width={40} />
                <Tooltip 
                   cursor={{ fill: '#ffffff05' }}
                   contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                   itemStyle={{ fontSize: '12px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '10px' }} />
                <Bar name="Ideal %" dataKey="alvo_ideal_pct" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={12} />
                <Bar name="Atual %" dataKey="real_atual_pct" fill="#10b981" radius={[0, 4, 4, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Evolução Histórica */}
        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-2xl lg:col-span-2">
          <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2 italic">
            <History className="w-4 h-4 text-blue-400" /> Evolução Patrimonial (USD)
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={snapshots || []}>
                <defs>
                  <linearGradient id="colorPat" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis dataKey="data" stroke="#555" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#555" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                   contentStyle={{ backgroundColor: '#0e1117', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                   itemStyle={{ color: '#fff', fontSize: '12px' }}
                   formatter={(value: any) => `$${Number(value || 0).toLocaleString()}`}
                />
                <Area 
                  type="monotone" 
                  name="Patrimônio"
                  dataKey="patrimonio_usd" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorPat)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Visão de Rebalanceamento e Performance */}
      <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-2xl overflow-hidden">
        <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2 italic">
          <Scale className="w-5 h-5 text-blue-400" /> 
          Performance e Alocação Estratégica
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-400 border-collapse">
            <thead>
              <tr className="bg-white/5 text-gray-300 border-y border-white/10 uppercase text-[10px] tracking-widest">
                <th className="p-4 font-bold">Ativo</th>
                <th className="p-4 font-bold text-right">Qté</th>
                <th className="p-4 font-bold text-right">Preço Médio</th>
                <th className="p-4 font-bold text-right">Atual</th>
                <th className="p-4 font-bold text-right">Valor USD</th>
                <th className="p-4 font-bold text-right">P/L %</th>
                <th className="p-4 font-bold text-right">Real %</th>
                <th className="p-4 font-bold text-right">Alvo %</th>
                <th className="p-4 font-bold text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.distribution?.map((item: any, i: number) => {
                const getStatusColor = (status: string) => {
                  if (status === 'Overexposed') return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
                  if (status === 'Underexposed') return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
                  return 'bg-white/5 text-gray-400 border-white/10';
                };

                return (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                    <td className="p-4 font-bold text-white uppercase">{item.name}</td>
                    <td className="p-4 text-right text-[12px]">{(item.quantidade || 0).toFixed(4)}</td>
                    <td className="p-4 text-right text-[12px]">${(item.preco_medio || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    <td className="p-4 text-right text-[12px]">${(item.preco_atual || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    <td className="p-4 text-right font-bold text-blue-400 italic">${(item.value || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    <td className={`p-4 text-right font-black ${(item.pnl_pct || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {(item.pnl_pct || 0) > 0 ? '+' : ''}{(item.pnl_pct || 0).toFixed(2)}%
                    </td>
                    <td className="p-4 text-right text-white font-black">{(item.real_atual_pct || 0).toFixed(1)}%</td>
                    <td className="p-4 text-right text-gray-500">{(item.alvo_ideal_pct || 0).toFixed(1)}%</td>
                    <td className="p-4 text-center">
                      <span className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest border ${getStatusColor(item.status)}`}>
                        {item.status || 'Ideal'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default HodlerDashboard;

