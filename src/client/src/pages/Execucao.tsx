import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { 
  Activity, 
  Target, 
  Calculator as CalcIcon, 
  ClipboardCheck, 
  TrendingUp, 
  BarChart3,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

const Execucao = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Risk Calculator State
  const [fixedRisk, setFixedRisk] = useState(100);
  const [margin, setMargin] = useState(100);
  const [entry, setEntry] = useState(0);
  const [stop, setStop] = useState(0);
  const [tp, setTp] = useState(0);

  // Checklist State
  const [checklist, setChecklist] = useState([
    { id: 1, label: "Liquidez já capturada ou distante (PH/PL/DoL)", checked: false },
    { id: 2, label: "Preço mitigando um POI (Order Block/Breaker/VA)", checked: false },
    { id: 3, label: "Mudança de caráter na estrutura (CHoCH)", checked: false },
    { id: 4, label: "Houve deslocamento institucional (Displacement)", checked: false },
    { id: 5, label: "Confluência em Zona correta (Premium/Discount)", checked: false },
    { id: 6, label: "Alvo de Liquidez interna/externa claro e definido", checked: false },
    { id: 7, label: "Relação Risco/Retorno para o alvo mínima de 3:1", checked: false },
    { id: 8, label: "Gatilho técnico confirmado em LTF (Execution Trigger)", checked: false }
  ]);

  const toggleCheck = (id: number) => {
    setChecklist(prev => prev.map(item => item.id === id ? { ...item, checked: !item.checked } : item));
  };

  const points = checklist.filter(c => c.checked).length;
  const score = (points / 8) * 5;

  const fetchData = async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const res = await axios.get('http://localhost:8000/api/v1/dashboard/analytics', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnalytics(res.data);
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user]);

  // Calculations
  const diffPct = entry > 0 && stop > 0 ? Math.abs(entry - stop) / entry : 0;
  const posNominal = diffPct > 0 ? fixedRisk / diffPct : 0;
  const leverage = margin > 0 ? Math.round(posNominal / margin) : 0;
  const rrReal = (entry > 0 && stop > 0 && tp > 0) ? Math.abs(tp - entry) / Math.abs(entry - stop) : 0;

  if (loading) return null;

  // Helper safely format metrics
  const fmt = (val: any, decimals: number = 1) => {
    if (val === undefined || val === null || isNaN(val)) return "0.0";
    return val.toFixed(decimals);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 animate-in fade-in duration-500">
      <div className="flex items-center gap-4 mb-10">
        <div className="p-3 bg-emerald-500/10 rounded-2xl">
          <Activity className="w-8 h-8 text-emerald-400" />
        </div>
        <div>
          <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Execução Tática</h1>
          <p className="text-gray-500 font-medium mt-1">Checklist de probabilidade e calculadora de alavancagem profissional.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        {/* Checklist de Probabilidade */}
        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
              <ClipboardCheck className="w-40 h-40 text-emerald-400" />
           </div>
           
           <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wider flex items-center gap-2">
              <Target className="w-5 h-5 text-emerald-400" /> 
              Auditoria de Probabilidade
           </h3>

           <div className="space-y-3 mb-8">
              {checklist.map(item => (
                <label 
                  key={item.id} 
                  className={`flex items-center gap-3 p-3.5 rounded-xl border border-transparent transition-all cursor-pointer ${
                    item.checked ? 'bg-emerald-400/10 border-emerald-400/20 text-emerald-400' : 'bg-white/5 text-gray-500 hover:bg-white/10'
                  }`}
                >
                  <input type="checkbox" checked={item.checked} onChange={() => toggleCheck(item.id)} className="hidden" />
                  <div className={`w-5 h-5 rounded flex items-center justify-center border-2 transition-all ${
                    item.checked ? 'bg-emerald-400 border-emerald-400' : 'border-gray-700'
                  }`}>
                    {item.checked && <CheckCircle2 className="w-4 h-4 text-dark" />}
                  </div>
                  <span className="text-sm font-medium">{item.label}</span>
                </label>
              ))}
           </div>

           <div className="bg-white/5 p-6 rounded-2xl border border-white/5 flex items-center justify-between">
              <div>
                 <span className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Trade Score</span>
                 <div className="flex items-center gap-3">
                    <span className="text-3xl font-black italic text-white">{fmt(score)} / 5.0</span>
                    <span className="text-emerald-400">{"⭐".repeat(Math.round(score || 0))}</span>
                 </div>
              </div>
              <div className={`px-4 py-1.5 rounded-xl text-[10px] font-bold border ${
                score >= 4.5 ? 'bg-emerald-500/20 text-[#39ff14] border-[#39ff14]/20' : 
                score >= 3 ? 'bg-yellow-500/20 text-yellow-400 border-yellow-400/20' : 
                'bg-rose-500/20 text-[#ff4040] border-[#ff4040]/20'
              }`}>
                {score >= 4.5 ? 'ALTA PROBABILIDADE' : score >= 3 ? 'PROBABILIDADE MÉDIA' : 'BAIXA PROBABILIDADE'}
              </div>
           </div>
        </div>

        {/* Calculadora de Posição */}
        <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 group">
           <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wider flex items-center gap-2">
              <CalcIcon className="w-5 h-5 text-emerald-400" /> 
              Calculadora de Risco e Lote
           </h3>
           
           <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="space-y-2">
                 <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Risco Fixo ($)</label>
                 <input 
                   type="number" 
                   value={fixedRisk} 
                   onChange={(e) => setFixedRisk(Number(e.target.value))}
                   className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:border-emerald-500 outline-none"
                 />
              </div>
              <div className="space-y-2">
                 <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Margem Disponível ($)</label>
                 <input 
                   type="number" 
                   value={margin} 
                   onChange={(e) => setMargin(Number(e.target.value))}
                   className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:border-emerald-500 outline-none"
                 />
              </div>
           </div>

           <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="space-y-2">
                 <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Entrada</label>
                 <input 
                   type="number" 
                   onChange={(e) => setEntry(Number(e.target.value))}
                   className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:border-emerald-500 outline-none"
                 />
              </div>
              <div className="space-y-2">
                 <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Stop Loss</label>
                 <input 
                   type="number" 
                   onChange={(e) => setStop(Number(e.target.value))}
                   className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:border-rose-500 outline-none"
                 />
              </div>
              <div className="space-y-2">
                 <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Take Profit</label>
                 <input 
                   type="number" 
                   onChange={(e) => setTp(Number(e.target.value))}
                   className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-white focus:border-emerald-500 outline-none"
                 />
              </div>
           </div>

           <div className="grid grid-cols-3 gap-4 border-t border-white/5 pt-8">
              <div className="text-center">
                 <span className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Alavancagem</span>
                 <span className="text-3xl font-black italic text-white">{leverage}x</span>
              </div>
              <div className="text-center">
                 <span className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Posição ($)</span>
                 <span className="text-3xl font-black italic text-white">${(posNominal/1000).toFixed(1)}k</span>
              </div>
              <div className="text-center">
                 <span className="text-[10px] font-bold text-gray-500 uppercase block mb-1">R/R Real</span>
                 <span className={`text-3xl font-black italic ${rrReal >= 3 ? 'text-[#39ff14]' : 'text-gray-500'}`}>{rrReal.toFixed(1)}R</span>
              </div>
           </div>

           {rrReal > 0 && rrReal < 3 && (
             <div className="mt-8 p-3 bg-[#ff4040]/10 border border-[#ff4040]/20 rounded-2xl flex items-center gap-3 text-[#ff4040]">
                <AlertCircle className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-widest">Atenção: Relação Risco/Retorno abaixo do plano (3:1)</span>
             </div>
           )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         {/* Performance por Dia */}
         <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8">
            <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2">
               <BarChart3 className="w-5 h-5 text-emerald-400" />
               Performance por Dia da Semana
            </h3>
            <div className="h-64 flex items-center justify-center">
               {analytics?.by_day && analytics.by_day.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                     <BarChart data={analytics.by_day}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                        <XAxis dataKey="dia_semana_pt" stroke="#4b5563" fontSize={10} axisLine={false} tickLine={false} />
                        <YAxis stroke="#4b5563" fontSize={10} axisLine={false} tickLine={false} />
                        <Tooltip 
                           contentStyle={{ backgroundColor: '#1a1e23', border: 'none', borderRadius: '12px' }}
                           itemStyle={{ color: '#10b981' }}
                        />
                        <Bar dataKey="resultado_r" radius={[8, 8, 0, 0]}>
                           {analytics.by_day.map((entry: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={entry.resultado_r >= 0 ? '#10b981' : '#f43f5e'} fillOpacity={0.6} />
                           ))}
                        </Bar>
                     </BarChart>
                  </ResponsiveContainer>
               ) : (
                  <p className="text-gray-600 text-xs font-bold uppercase tracking-widest italic">Aguardando dados semanais...</p>
               )}
            </div>
         </div>

         {/* Ativos mais Lucrativos */}
         <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8">
            <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2">
               <TrendingUp className="w-5 h-5 text-emerald-400" />
               Performance por Ativo
            </h3>
            <div className="h-64 flex items-center justify-center">
               {analytics?.by_asset && analytics.by_asset.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                     <BarChart layout="vertical" data={analytics.by_asset.slice(0, 6)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" horizontal={false} />
                        <XAxis type="number" stroke="#4b5563" fontSize={10} axisLine={false} tickLine={false} />
                        <YAxis dataKey="ativo" type="category" stroke="#4b5563" fontSize={10} axisLine={false} tickLine={false} width={80} />
                        <Tooltip 
                           contentStyle={{ backgroundColor: '#1a1e23', border: 'none', borderRadius: '12px' }}
                           itemStyle={{ color: '#10b981' }}
                        />
                        <Bar dataKey="resultado_r" radius={[0, 8, 8, 0]}>
                           {analytics.by_asset.map((entry: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={entry.resultado_r >= 0 ? '#10b981' : '#f43f5e'} fillOpacity={0.6} />
                           ))}
                        </Bar>
                     </BarChart>
                  </ResponsiveContainer>
               ) : (
                  <p className="text-gray-600 text-xs font-bold uppercase tracking-widest italic">Analisando performance de ativos...</p>
               )}
            </div>
         </div>
      </div>
    </div>
  );
};

export default Execucao;
