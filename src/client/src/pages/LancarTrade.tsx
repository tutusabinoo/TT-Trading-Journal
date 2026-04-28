import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { useAccounts } from '../contexts/AccountContext';
import { 
  PlusCircle, 
  Upload as UploadIcon, 
  FileText, 
  Check, 
  AlertTriangle,
  Loader2,
  TrendingUp,
  Target,
  PenTool,
  DollarSign
} from 'lucide-react';

const LancarTrade = () => {
  const { user } = useAuth();
  const { accounts, activeAccountId, setActiveAccountId } = useAccounts();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [pnlUsd, setPnlUsd] = useState<number>(0);
  const [riskUsd, setRiskUsd] = useState<number>(0);

  // Manual Form State
  const [formData, setFormData] = useState({
    ativo: "",
    direcao: "LONG",
    setup: "SMT",
    data: new Date().toISOString().slice(0, 16), // datetime-local format
    erro_comum: "",
    licao_do_dia: "",
    session: "Ásia",
    checklist_score: 8,
    conta_id: activeAccountId || ""
  });

  // Sync conta_id with activeAccountId
  useEffect(() => {
    if (activeAccountId) {
      setFormData(prev => ({ ...prev, conta_id: activeAccountId }));
      const activeAcc = accounts.find(a => a.id === activeAccountId);
      if (activeAcc) {
        const calculatedRisk = (Number(activeAcc.tamanho_banca_usd || 0) * Number(activeAcc.risco_pct || 0)) / 100;
        setRiskUsd(calculatedRisk);
      }
    }
  }, [activeAccountId, accounts]);

  // CSV State
  const [file, setFile] = useState<File | null>(null);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const token = await user.getIdToken();
      
      // Calculate RR
      const rr = riskUsd > 0 ? pnlUsd / riskUsd : 0;

      const payload = {
        ...formData,
        resultado_r: rr,
        pnl_usd: pnlUsd,
        valor_risco_r: riskUsd,
        data: formData.data // FastAPI expects datetime format
      };

      await axios.post('http://localhost:8000/api/v1/trades/', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess("Trade lançado com sucesso no terminal!");
      setFormData({
        ativo: "",
        direcao: "LONG",
        setup: "SMT",
        data: new Date().toISOString().slice(0, 16),
        erro_comum: "",
        licao_do_dia: "",
        session: "Ásia",
        checklist_score: 8,
        conta_id: activeAccountId || ""
      });
      setPnlUsd(0);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Erro ao conectar com o terminal.");
    } finally {
      setLoading(false);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !file) return;
    setLoading(true);
    setError(null);
    setSuccess(null);

    const data = new FormData();
    data.append('file', file);
    if (activeAccountId) data.append('sub_account_id', activeAccountId);

    try {
      const token = await user.getIdToken();
      const res = await axios.post('http://localhost:8000/api/v1/trades/import', data, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      setSuccess(res.data.message);
      setFile(null);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Erro ao importar arquivo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 animate-in fade-in duration-500">
      <div className="flex items-center gap-4 mb-10">
        <div className="p-3 bg-[#60B4FF]/10 rounded-2xl border border-[#60B4FF]/20">
          <PlusCircle className="w-8 h-8 text-[#60B4FF]" />
        </div>
        <div>
          <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Lançamento Operacional</h1>
          <p className="text-slate-500 font-medium mt-1">Registre suas operações manualmente ou importe dados da Exchange.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Manual Form */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
            <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2">
              <PenTool className="w-5 h-5 text-[#60B4FF]" /> 
              Input Financeiro
            </h3>

            <form onSubmit={handleManualSubmit} className="space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                   <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Subconta</label>
                   <select 
                     value={formData.conta_id}
                     onChange={(e) => {
                       setFormData({...formData, conta_id: e.target.value});
                       setActiveAccountId(e.target.value);
                     }}
                     className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all cursor-pointer font-bold"
                   >
                     {accounts.map(acc => (
                       <option key={acc.id} value={acc.id}>{acc.nome}</option>
                     ))}
                   </select>
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Ativo / Par</label>
                    <input 
                      type="text" 
                      placeholder="Ex: BTC/USDT"
                      required
                      value={formData.ativo}
                      onChange={(e) => setFormData({...formData, ativo: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Sessão Operacional</label>
                    <select 
                      value={formData.session}
                      onChange={(e) => setFormData({...formData, session: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all cursor-pointer font-bold appearance-none"
                    >
                      <option value="Ásia">Ásia</option>
                      <option value="Londres">Londres</option>
                      <option value="Nova York">Nova York</option>
                    </select>
                  </div>
               </div>

               <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Direção</label>
                    <select 
                      value={formData.direcao}
                      onChange={(e) => setFormData({...formData, direcao: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all cursor-pointer font-bold appearance-none"
                    >
                      <option value="LONG">LONG</option>
                      <option value="SHORT">SHORT</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Lucro/Prejuízo ($)</label>
                    <div className="relative">
                      <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input 
                        type="number" 
                        step="0.01"
                        required
                        value={pnlUsd}
                        onChange={(e) => setPnlUsd(Number(e.target.value))}
                        className={`w-full bg-white/5 border rounded-2xl pl-10 pr-6 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all font-black ${
                          pnlUsd > 0 ? 'border-[#60B4FF]/20' : pnlUsd < 0 ? 'border-slate-500/20' : 'border-white/10'
                        }`}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Valor do R ($)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      required
                      value={riskUsd}
                      onChange={(e) => setRiskUsd(Number(e.target.value))}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all font-black"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Data/Hora</label>
                    <input 
                      type="datetime-local" 
                      required
                      value={formData.data}
                      onChange={(e) => setFormData({...formData, data: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all text-xs font-bold"
                    />
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                   <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Setup Utilizado</label>
                   <input 
                     type="text" 
                     placeholder="Ex: SMT Divergence"
                     value={formData.setup}
                     onChange={(e) => setFormData({...formData, setup: e.target.value})}
                     className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all font-bold"
                   />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Resultado Calculado</label>
                    <div className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 flex items-center justify-between">
                       <span className="text-slate-500 text-xs font-bold uppercase tracking-widest">Relação R</span>
                       <span className={`text-2xl font-black italic tracking-tighter ${pnlUsd >= 0 ? 'text-[#60B4FF]' : 'text-slate-400'}`}>
                          {riskUsd > 0 ? (pnlUsd / riskUsd).toFixed(2) : '0.00'}R
                       </span>
                    </div>
                 </div>
               </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Feedback / Erro Comum</label>
                    <input 
                      type="text" 
                      placeholder="O que deu errado neste trade?"
                      value={formData.erro_comum}
                      onChange={(e) => setFormData({...formData, erro_comum: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Checklist Score (1-8)</label>
                    <input 
                      type="number" 
                      min="1"
                      max="8"
                      value={formData.checklist_score}
                      onChange={(e) => setFormData({...formData, checklist_score: parseInt(e.target.value)})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all font-black"
                    />
                  </div>
                </div>

               <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Lição do Dia</label>
                  <textarea 
                    placeholder="Anote o principal aprendizado..."
                    value={formData.licao_do_dia}
                    onChange={(e) => setFormData({...formData, licao_do_dia: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-[#60B4FF]/40 outline-none transition-all h-32 resize-none"
                  />
               </div>

               <button 
                 type="submit" 
                 disabled={loading}
                 className="w-full bg-[#60B4FF] text-slate-900 font-black px-8 py-5 rounded-3xl flex items-center justify-center gap-3 shadow-lg shadow-[#60B4FF]/20 active:scale-95 transition-all text-xl tracking-tighter italic uppercase"
               >
                 {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <TrendingUp className="w-6 h-6" />}
                 Efetivar Registro no Terminal
               </button>
            </form>
          </div>
        </div>

        {/* Sidebar Actions */}
        <div className="space-y-8">
           {/* CSV Import */}
           <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
              <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wider flex items-center gap-2">
                <UploadIcon className="w-5 h-5 text-[#60B4FF]" /> 
                Importar CSV
              </h3>
              
              <div className="mb-6">
                <label className="group block w-full aspect-square bg-white/5 border-2 border-dashed border-white/10 rounded-3xl cursor-pointer hover:border-[#60B4FF]/50 hover:bg-[#60B4FF]/5 transition-all relative overflow-hidden">
                   <input 
                     type="file" 
                     accept=".csv"
                     onChange={(e) => setFile(e.target.files?.[0] || null)}
                     className="hidden" 
                   />
                   <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                      <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                         <FileText className="w-8 h-8 text-slate-500 group-hover:text-[#60B4FF]" />
                      </div>
                      <span className="text-sm font-bold text-slate-400 group-hover:text-white">
                         {file ? file.name : "Clique para selecionar ou arraste o CSV"}
                      </span>
                      <span className="text-[10px] text-slate-600 mt-2 uppercase tracking-widest font-black italic">Formato Exchange (JSON/CSV)</span>
                   </div>
                </label>
              </div>

              <button 
                onClick={handleImportSubmit}
                disabled={loading || !file}
                className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-bold transition-all ${
                  !file ? 'bg-white/5 text-slate-600 cursor-not-allowed' : 'bg-[#60B4FF]/20 text-[#60B4FF] border border-[#60B4FF]/20 hover:bg-[#60B4FF]/30'
                }`}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Target className="w-4 h-4" />}
                Sincronizar Arquivo
              </button>
           </div>

           {/* Status Messages */}
           {(success || error) && (
              <div className={`p-6 rounded-3xl border animate-in slide-in-from-right duration-500 ${
                success ? 'bg-emerald-400/10 border-emerald-400/20 text-emerald-400' : 'bg-rose-400/10 border-rose-400/20 text-rose-400'
              }`}>
                 <div className="flex items-start gap-4">
                    {success ? <Check className="w-6 h-6 shrink-0" /> : <AlertTriangle className="w-6 h-6 shrink-0" />}
                    <div>
                       <h4 className="font-bold uppercase tracking-widest text-sm mb-1">{success ? "Sucesso!" : "Erro na Operação"}</h4>
                       <p className="text-xs font-medium opacity-80 leading-relaxed">{success || error}</p>
                    </div>
                 </div>
              </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default LancarTrade;
