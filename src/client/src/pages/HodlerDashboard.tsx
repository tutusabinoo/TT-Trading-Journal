import { useState, useEffect } from 'react';

import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip,
  Legend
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

import NeonStatCard from '../components/Dashboard/NeonStatCard';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

const HodlerDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await axios.get('http://localhost:8000/api/v1/hodler/portfolio', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data);
    } catch (error) {
      console.error("Erro ao carregar portfolio:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user]);

  if (loading) return (
    <div className="flex h-[70vh] items-center justify-center">
       <div className="text-blue-400 font-bold animate-pulse uppercase tracking-widest italic flex flex-col items-center gap-4">
         <Wallet className="w-12 h-12" />
         Auditando Blockchain e Cotações e Tempo Real...
       </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 animate-in fade-in duration-500 pb-20">
      <div className="flex items-center gap-4 mb-10">
        <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20">
          <Wallet className="w-8 h-8 text-blue-400" />
        </div>
        <div>
          <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Portfolio Hodler</h1>
          <p className="text-gray-500 font-medium mt-1">Gestão de ativos de longo prazo e alocação estratégica.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <NeonStatCard 
          label="Patrimônio Atual (USD)" 
          value={`$${(data?.patrimonio_atual_usd || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`} 
          icon={Coins} 
          type="positive"
          subValue={`Total Investido: $${(data?.total_invested || 0).toLocaleString()}`}
        />
        <NeonStatCard 
          label="Ativos Monitorados" 
          value={data?.asset_count || 0} 
          icon={PieIcon} 
          type="neutral"
          subValue="Diversificação da carteira"
        />
        <NeonStatCard 
          label="Status Geral" 
          value="ON-CHAIN" 
          icon={ArrowUpRight} 
          type="positive"
          subValue="Conectado com KuCoin API"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        {/* Allocation Chart */}
        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 relative overflow-hidden group shadow-2xl">
           <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
              <PieIcon className="w-40 h-40 text-blue-400" />
           </div>
           
           <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2 italic">
              <PieIcon className="w-5 h-5 text-blue-400" /> 
              Alocação por Ativo (%)
           </h3>

           <div className="h-[350px] w-full">
             {data?.distribution?.length > 0 ? (
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                   <Pie
                     data={data.distribution}
                     cx="50%"
                     cy="50%"
                     innerRadius={80}
                     outerRadius={120}
                     paddingAngle={5}
                     dataKey="value"
                     stroke="none"
                   >
                     {data.distribution.map((entry: any, index: number) => (
                       <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                     ))}
                   </Pie>
                   <Tooltip 
                     contentStyle={{ backgroundColor: '#1a1e23', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                     itemStyle={{ color: '#fff', fontSize: '12px' }}
                     formatter={(value: any) => `$${Number(value).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`}
                   />
                   <Legend verticalAlign="bottom" height={36}/>
                 </PieChart>
               </ResponsiveContainer>
             ) : (
               <div className="h-full flex flex-col items-center justify-center text-gray-600 italic">
                  <Info className="w-8 h-8 mb-2 opacity-20" />
                  <span>Sem dados para exibir o gráfico</span>
               </div>
             )}
           </div>
        </div>

        {/* Recent Operation Table */}
        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-2xl">
           <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2 italic">
              <History className="w-5 h-5 text-blue-400" /> 
              Posições Recentes
           </h3>

           <div className="space-y-4">
              {data?.recent_holds?.length > 0 ? (
                data.recent_holds.map((h: any) => (
                  <div key={h.id} className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between hover:bg-white/10 transition-all group">
                     <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center font-bold text-blue-400">
                           {h.ativo.substring(0, 1)}
                        </div>
                        <div>
                           <div className="text-white font-bold">{h.ativo}</div>
                           <div className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">{new Date(h.data).toLocaleDateString('pt-BR')}</div>
                        </div>
                     </div>
                     <div className="text-right">
                        <div className="text-white font-black italic">${h.valor_investido}</div>
                        <div className="text-[10px] text-emerald-400 font-bold uppercase">{h.quantidade} UNIDADES</div>
                     </div>
                  </div>
                ))
              ) : (
                <div className="text-gray-600 italic text-center py-10 uppercase text-xs tracking-widest">Nenhuma posição registrada</div>
              )}
           </div>
        </div>
      </div>

      {/* Visão de Rebalanceamento */}
      <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-2xl overflow-hidden">
        <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2 italic">
          <Scale className="w-5 h-5 text-blue-400" /> 
          Visão de Rebalanceamento
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-400 border-collapse">
            <thead>
              <tr className="bg-white/5 text-gray-300 border-y border-white/10 uppercase text-[10px] tracking-widest">
                <th className="p-4 font-bold">Ativo</th>
                <th className="p-4 font-bold text-right">Quantidade</th>
                <th className="p-4 font-bold text-right">Preço Atual</th>
                <th className="p-4 font-bold text-right">Valor USD</th>
                <th className="p-4 font-bold text-right">% Real Atual</th>
                <th className="p-4 font-bold text-right">Alvo Ideal (%)</th>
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
                    <td className="p-4 text-right">{item.quantidade.toFixed(4)}</td>
                    <td className="p-4 text-right">${item.preco_atual.toFixed(2)}</td>
                    <td className="p-4 text-right font-bold text-blue-400 italic">${item.value.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                    <td className="p-4 text-right text-white font-black">{item.real_atual_pct.toFixed(1)}%</td>
                    <td className="p-4 text-right">{item.alvo_ideal_pct.toFixed(1)}%</td>
                    <td className="p-4 text-center">
                      <span className={`px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border ${getStatusColor(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {(!data?.distribution || data.distribution.length === 0) && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-600 italic">
                    Nenhum ativo configurado ou saldo disponível. Verifique as configurações Hodler.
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

export default HodlerDashboard;

