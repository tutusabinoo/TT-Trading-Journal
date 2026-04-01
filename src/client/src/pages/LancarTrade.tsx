import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { 
  PlusCircle, 
  Upload as UploadIcon, 
  FileText, 
  Check, 
  AlertTriangle,
  Loader2,
  TrendingUp,
  Target,
  PenTool
} from 'lucide-react';

const LancarTrade = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Manual Form State
  const [formData, setFormData] = useState({
    ativo: "",
    direcao: "LONG",
    setup: "SMT",
    resultado_r: 0,
    data: new Date().toISOString().split('T')[0],
    erro_comum: "",
    licao_do_dia: ""
  });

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
      await axios.post('http://localhost:8000/api/v1/trades/', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess("Trade lançado com sucesso no terminal!");
      setFormData({
        ativo: "",
        direcao: "LONG",
        setup: "SMT",
        resultado_r: 0,
        data: new Date().toISOString().split('T')[0],
        erro_comum: "",
        licao_do_dia: ""
      });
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
        <div className="p-3 bg-emerald-500/10 rounded-2xl">
          <PlusCircle className="w-8 h-8 text-emerald-400" />
        </div>
        <div>
          <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Lançamento Operacional</h1>
          <p className="text-gray-500 font-medium mt-1">Registre suas operações manualmente ou importe dados da Exchange.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Manual Form */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
            <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2">
              <PenTool className="w-5 h-5 text-emerald-400" /> 
              Input Manual
            </h3>

            <form onSubmit={handleManualSubmit} className="space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="space-y-2">
                   <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Ativo / Par</label>
                   <input 
                     type="text" 
                     placeholder="Ex: BTC/USDT"
                     required
                     value={formData.ativo}
                     onChange={(e) => setFormData({...formData, ativo: e.target.value})}
                     className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-emerald-500 outline-none transition-all"
                   />
                 </div>
                 <div className="space-y-2">
                   <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Setup Utilizado</label>
                   <input 
                     type="text" 
                     placeholder="Ex: SMT Divergence"
                     value={formData.setup}
                     onChange={(e) => setFormData({...formData, setup: e.target.value})}
                     className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-emerald-500 outline-none transition-all"
                   />
                 </div>
               </div>

               <div className="grid grid-cols-3 gap-6">
                 <div className="space-y-2">
                   <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Direção</label>
                   <select 
                     value={formData.direcao}
                     onChange={(e) => setFormData({...formData, direcao: e.target.value})}
                     className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-emerald-500 outline-none transition-all cursor-pointer"
                   >
                     <option value="LONG">LONG</option>
                     <option value="SHORT">SHORT</option>
                   </select>
                 </div>
                 <div className="space-y-2">
                   <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Resultado (R)</label>
                   <input 
                     type="number" 
                     step="0.01"
                     required
                     value={formData.resultado_r}
                     onChange={(e) => setFormData({...formData, resultado_r: Number(e.target.value)})}
                     className={`w-full bg-white/5 border rounded-2xl px-6 py-4 text-white focus:border-emerald-500 outline-none transition-all ${
                       formData.resultado_r > 0 ? 'border-[#39ff14]/20' : formData.resultado_r < 0 ? 'border-[#ff4040]/20' : 'border-white/10'
                     }`}
                   />
                 </div>
                 <div className="space-y-2">
                   <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Data</label>
                   <input 
                     type="date" 
                     required
                     value={formData.data}
                     onChange={(e) => setFormData({...formData, data: e.target.value})}
                     className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-emerald-500 outline-none transition-all"
                   />
                 </div>
               </div>

               <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Feedback / Erro Comum</label>
                  <input 
                    type="text" 
                    placeholder="O que deu errado neste trade?"
                    value={formData.erro_comum}
                    onChange={(e) => setFormData({...formData, erro_comum: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-emerald-500 outline-none transition-all"
                  />
               </div>

               <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Lição do Dia</label>
                  <textarea 
                    placeholder="Anote o principal aprendizado..."
                    value={formData.licao_do_dia}
                    onChange={(e) => setFormData({...formData, licao_do_dia: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:border-emerald-500 outline-none transition-all h-32 resize-none"
                  />
               </div>

               <button 
                 type="submit" 
                 disabled={loading}
                 className="w-full bg-gradient-premium text-dark font-black px-8 py-5 rounded-2xl flex items-center justify-center gap-3 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all text-lg tracking-tighter italic uppercase"
               >
                 {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <TrendingUp className="w-5 h-5" />}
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
                <UploadIcon className="w-5 h-5 text-emerald-400" /> 
                Importar CSV
              </h3>
              
              <div className="mb-6">
                <label className="group block w-full aspect-square bg-white/5 border-2 border-dashed border-white/10 rounded-3xl cursor-pointer hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all relative overflow-hidden">
                   <input 
                     type="file" 
                     accept=".csv"
                     onChange={(e) => setFile(e.target.files?.[0] || null)}
                     className="hidden" 
                   />
                   <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                      <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                         <FileText className="w-8 h-8 text-gray-500 group-hover:text-emerald-400" />
                      </div>
                      <span className="text-sm font-bold text-gray-400 group-hover:text-white">
                         {file ? file.name : "Clique para selecionar ou arraste o CSV"}
                      </span>
                      <span className="text-[10px] text-gray-600 mt-2 uppercase tracking-widest font-black italic">Formato Exchange (JSON/CSV)</span>
                   </div>
                </label>
              </div>

              <button 
                onClick={handleImportSubmit}
                disabled={loading || !file}
                className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-bold transition-all ${
                  !file ? 'bg-white/5 text-gray-600 cursor-not-allowed' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/30'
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
