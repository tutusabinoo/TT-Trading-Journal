import { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import NeonStatCard from '../components/Dashboard/NeonStatCard';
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
  EyeOff
} from 'lucide-react';

const MentoriaPage = () => {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [mentees, setMentees] = useState<any[]>([]);
  const [selectedMentee, setSelectedMentee] = useState<any>(null);
  const [menteeSummary, setMenteeSummary] = useState<any>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  useEffect(() => {
    if (user && token) {
      fetchMentees();
    }
  }, [user, token]);

  const fetchMentees = async () => {
    try {
      setLoading(true);
      const response = await axios.get('http://localhost:8000/api/v1/mentor/mentees', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMentees(response.data);
    } catch (error) {
      console.error("Erro ao buscar mentorados:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMenteeSummary = async (menteeId: string) => {
    try {
      setLoadingSummary(true);
      const response = await axios.get(`http://localhost:8000/api/v1/mentor/mentees/${menteeId}/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMenteeSummary(response.data);
    } catch (error) {
      console.error("Erro ao buscar resumo do mentorado:", error);
    } finally {
      setLoadingSummary(false);
    }
  };

  const selectMentee = (mentee: any) => {
    setSelectedMentee(mentee);
    fetchMenteeSummary(mentee.id);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-emerald-400 gap-4">
        <Loader2 className="w-12 h-12 animate-spin" />
        <span className="text-xl font-black italic uppercase tracking-widest animate-pulse">
          Acessando Portal do Mentor...
        </span>
      </div>
    );
  }

  const fmt = (val: any, decimals: number = 1) => {
    if (val === undefined || val === null || isNaN(val)) return "0.0";
    return Number(val).toFixed(decimals);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 animate-in fade-in duration-700 pb-20">
      {/* Header */}
      <div className="flex items-center gap-4 mb-10">
        <div className="p-3 bg-purple-500/10 rounded-2xl">
          <ShieldCheck className="w-8 h-8 text-purple-400" />
        </div>
        <div>
          <h1 className="text-4xl font-black text-white uppercase tracking-tighter italic leading-none">Portal de Mentoria</h1>
          <p className="text-gray-500 font-medium mt-1">Supervisão Técnica e Acompanhamento de Performance.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Mentees List */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white/5 border border-white/5 rounded-3xl p-6">
            <h3 className="text-white font-bold uppercase tracking-widest text-xs mb-6 flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-400" /> Mentorados Ativos
            </h3>
            
            <div className="space-y-2">
              {mentees.map(m => (
                <button
                  key={m.id}
                  onClick={() => selectMentee(m)}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border ${
                    selectedMentee?.id === m.id 
                    ? 'bg-purple-500/10 border-purple-500/30 text-white' 
                    : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex flex-col items-start min-w-0">
                    <span className="text-sm font-bold truncate w-full">{m.nome}</span>
                    <span className="text-[10px] opacity-50 truncate w-full">{m.email}</span>
                  </div>
                  <ChevronRight className={`w-4 h-4 ${selectedMentee?.id === m.id ? 'text-purple-400' : 'text-gray-700'}`} />
                </button>
              ))}
              
              {mentees.length === 0 && (
                <div className="text-center py-10">
                  <p className="text-gray-600 text-xs italic">Nenhum mentorado compartilhou dados ainda.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mentee Data View */}
        <div className="lg:col-span-3">
          {selectedMentee ? (
            <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
              {/* Privacy Warning */}
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-center gap-3">
                <EyeOff className="text-amber-500 w-5 h-5 flex-shrink-0" />
                <p className="text-amber-200/70 text-[10px] leading-relaxed uppercase font-bold tracking-wider">
                  Modo de Privacidade Ativado: Valores financeiros omitidos. Visualização restrita a métricas operacionais e R-multiple.
                </p>
              </div>

              {/* Mentee Profile Header */}
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-xl shadow-purple-500/20">
                  <span className="text-3xl font-black text-white italic">{selectedMentee.nome[0].toUpperCase()}</span>
                </div>
                <div>
                  <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter leading-none">{selectedMentee.nome}</h2>
                  <p className="text-purple-400 font-bold text-xs tracking-widest mt-1 uppercase">Relatórios de Performance Técnica</p>
                </div>
              </div>

              {loadingSummary ? (
                <div className="flex items-center gap-3 text-purple-400 italic font-bold py-20">
                  <Loader2 className="w-6 h-6 animate-spin" /> Carregando métricas...
                </div>
              ) : menteeSummary && (
                <div className="space-y-10">
                  {/* Stats Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <NeonStatCard 
                      label="Assertividade" 
                      value={`${fmt(menteeSummary.win_rate)}%`} 
                      icon={Target} 
                      type="positive"
                      subValue={`Liquid: ${fmt(menteeSummary.liquid_win_rate)}%`}
                    />
                    <NeonStatCard 
                      label="PnL Técnico" 
                      value={`${fmt(menteeSummary.total_r)}R`} 
                      icon={TrendingUp} 
                      type="positive"
                      subValue="Acumulado total"
                    />
                    <NeonStatCard 
                      label="Expectativa" 
                      value={`${fmt(menteeSummary.expectancy, 2)}R`} 
                      icon={Zap} 
                      type="positive"
                      subValue="Retorno p/ trade"
                    />
                    <NeonStatCard 
                      label="Profit Factor" 
                      value={fmt(menteeSummary.profit_factor, 2)} 
                      icon={Layers} 
                      type="positive"
                      subValue="Eficiência"
                    />
                  </div>

                  {/* Future Analysis Block (Meta 2.0) */}
                  <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                      <Zap className="w-32 h-32 text-purple-500" />
                    </div>
                    <h4 className="text-white font-black italic uppercase tracking-widest mb-6">Projeção Meta 2.0</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                       <div className="bg-white/5 p-6 rounded-2xl border border-white/5">
                          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Necessário Próx. 10</span>
                          <div className="text-3xl font-black text-purple-400 italic mt-2">{fmt(menteeSummary.meta_2_0?.next_10, 2)} R</div>
                       </div>
                       <div className="bg-white/5 p-6 rounded-2xl border border-white/5">
                          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Necessário Próx. 50</span>
                          <div className="text-3xl font-black text-white italic mt-2">{fmt(menteeSummary.meta_2_0?.next_50, 2)} R</div>
                       </div>
                    </div>
                  </div>

                  <div className="text-center py-6 border-t border-white/5">
                    <p className="text-gray-600 text-[10px] italic">Para análise histórica completa, solicite a exportação do PDF ao mentorado.</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center bg-white/5 border border-dashed border-white/10 rounded-3xl p-20 text-gray-600">
               <Search className="w-16 h-16 mb-4 opacity-20" />
               <p className="text-lg font-bold italic uppercase tracking-widest opacity-30">Selecione um mentorado para auditar</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MentoriaPage;
