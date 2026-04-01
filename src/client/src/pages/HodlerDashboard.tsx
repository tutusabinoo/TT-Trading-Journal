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
  Info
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
       <div className="text-blue-400 font-bold animate-pulse">CARREGANDO PORTFÓLIO...</div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 animate-in fade-in duration-500">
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
          label="Total Investido" 
          value={`$${(data?.total_invested || 0).toLocaleString()}`} 
          icon={Coins} 
          type="neutral"
          subValue="Valor nominal de entrada"
        />
        <NeonStatCard 
          label="Ativos Diferentes" 
          value={data?.asset_count || 0} 
          icon={PieIcon} 
          type="neutral"
          subValue="Diversificação da carteira"
        />
        <NeonStatCard 
          label="Status Geral" 
          value="ATIVO" 
          icon={ArrowUpRight} 
          type="positive"
          subValue="Estratégia de acumulação"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Allocation Chart */}
        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
              <PieIcon className="w-40 h-40 text-blue-400" />
           </div>
           
           <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2">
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
                     contentStyle={{ backgroundColor: '#1a1e23', border: 'none', borderRadius: '12px' }}
                     itemStyle={{ color: '#fff' }}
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
        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8">
           <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2">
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
                           <div className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">{h.data}</div>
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
    </div>
  );
};

export default HodlerDashboard;
