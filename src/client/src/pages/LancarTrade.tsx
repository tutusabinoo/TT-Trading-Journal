import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { useAccounts } from '../contexts/AccountContext';
import {
  PlusCircle,
  BrainCircuit,
  Activity,
  AlertTriangle,
  Check,
  Loader2,
  Globe,
  Cpu,
  Link as LinkIcon,
  Smartphone
} from 'lucide-react';

const MOTIVOS_STOP = ["", "Stop de jogo", "Erro técnico/de leitura", "Erro de disciplina"];
const ERROS_COMUNS = [
  "",
  "Sufocar o Trade (BE cedo demais)",
  "Alvo Encurtado (Sair antes do 3:1)",
  "Ignorar Contexto Macro (Contra HTF)",
  "FOMO (Forçar setup pelo RR alto)",
  "Antecipar Sweep (Entrar sem liquidez limpa)",
  "Operar no Ruído (Feriado/Fim de Semana)",
  "Overtrading (Não respeitar limite de stops)",
  "Revenge Trading (Vingança)",
  "Gatilho Inexistente (Entrar sem CHoCH em LTF)",
  "Falta de Confluência (Setup Incompleto)",
  "Risco Excessivo (Lote fora do plano)"
];
const SESSIONS = ["Ásia", "Europa", "Nova York (NY)"];
const SENTIMENTOS = ["Normal", "Ganância", "Vingança", "Medo", "Hesitação", "Excesso de Confiança"];

const BROKERS = [
  { name: 'OKX', category: 'Crypto' },
  { name: 'BitGet', category: 'Crypto' },
  { name: 'Bybit', category: 'Crypto' },
  { name: 'Hyperliquid', category: 'Perpetual DEX' },
  { name: 'Tickmill', category: 'Forex' },
  { name: 'Clear', category: 'Ações BR' },
];

const LancarTrade = () => {
  const { token } = useAuth();
  const { accounts, activeAccountId } = useAccounts();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'manual' | 'api'>('manual');

  // Auto-hide success message after 5 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  const activeAccount = accounts.find(a => a.id === activeAccountId);
  const baseRiskUsd = activeAccount ? (Number(activeAccount.tamanho_banca_usd || 0) * Number(activeAccount.risco_pct || 0)) / 100 : 0;

  const [formData, setFormData] = useState({
    ativo: "",
    tipo: "Long",
    setup: "",
    pnl_bruto: "",
    taxas_fees: "0",
    data: new Date().toISOString().slice(0, 10),
    motivo_stop: "",
    erro_comum: "",
    session: "",
    mfe: "",
    mae: "",
    sentimento: "Normal",
    checklist_score: "8",
    licao_do_dia: "",
    imagem_url: ""
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!activeAccountId) {
      setError("Nenhuma conta ativa selecionada.");
      return;
    }

    if (!formData.ativo) {
      setError("O campo Ativo é obrigatório.");
      return;
    }

    if (!formData.pnl_bruto && formData.pnl_bruto !== "0") {
      setError("PnL Bruto é obrigatório.");
      return;
    }

    setLoading(true);

    try {
      const pnlBruto = parseFloat(formData.pnl_bruto || "0");
      const taxas = parseFloat(formData.taxas_fees || "0");
      const resultado_financeiro_liquido = pnlBruto - taxas;

      let resultado_r_calc = 0;
      if (baseRiskUsd > 0) {
        resultado_r_calc = resultado_financeiro_liquido / baseRiskUsd;
      }

      let status_be = null;
      if (resultado_r_calc >= -0.2 && resultado_r_calc <= 0.2) {
        status_be = "BE";
      }

      const maeValue = formData.mae ? parseFloat(formData.mae) : null;
      const finalMae = (pnlBruto > 0 && maeValue !== null && maeValue > 0) ? maeValue : null;

      const mfeValue = formData.mfe ? parseFloat(formData.mfe) : null;

      const payload = {
        conta_id: activeAccountId,
        data: formData.data,
        ativo: formData.ativo.toUpperCase(),
        tipo: formData.tipo,
        direcao: formData.tipo, // manter fallback
        setup: formData.setup || null,
        resultado_r: parseFloat(resultado_r_calc.toFixed(2)),
        status_be: status_be,
        motivo_stop: formData.motivo_stop.trim() || null,
        erro_comum: formData.erro_comum.trim() || null,
        licao_do_dia: formData.licao_do_dia.trim() || null,
        imagem_url: formData.imagem_url.trim() || null,
        importado_csv: 0,
        pnl_bruto: pnlBruto,
        taxas_fees: taxas,
        resultado_financeiro: resultado_financeiro_liquido,
        pnl_usd: resultado_financeiro_liquido, // fallback legado
        mfe: mfeValue,
        mae: finalMae,
        session: formData.session,
        sentimento: formData.sentimento,
        checklist_score: parseInt(formData.checklist_score, 10)
      };

      const response = await axios.post('/api/v1/trades/', payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.status === 'success') {
        setSuccess(`Trade de ${formData.ativo} registrado com sucesso! R: ${resultado_r_calc.toFixed(2)}`);

        // Reset state but keep dates and some sensible defaults
        setFormData(prev => ({
          ...prev,
          ativo: "",
          pnl_bruto: "",
          taxas_fees: "0",
          licao_do_dia: "",
          imagem_url: "",
          mfe: "",
          mae: "",
          motivo_stop: "",
          erro_comum: ""
        }));
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || "Erro ao salvar o trade. Verifique os dados.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-8 pt-10 max-w-7xl mx-auto min-h-screen pb-24">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3 italic uppercase tracking-tighter">
            <PlusCircle className="text-emerald-500 w-8 h-8" />
            Lançar Trade
          </h1>
          <p className="text-slate-400 mt-2">
            {mode === 'manual' 
              ? `Registro manual sincronizado com as configurações de risco de $${baseRiskUsd.toFixed(2)} por 1R.`
              : 'Conecte suas contas para sincronização automática de trades.'}
          </p>
        </div>

        {/* --- SWITCH MODE --- */}
        <div className="flex bg-[#13171f] p-1 rounded-xl border border-white/5 shadow-2xl">
          <button 
            onClick={() => setMode('manual')}
            className={`px-6 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2 ${
              mode === 'manual' 
                ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            Lançamento Manual
          </button>
          <button 
            onClick={() => setMode('api')}
            className={`px-6 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2 ${
              mode === 'api' 
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Cpu className="w-4 h-4" />
            Conectar API
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 bg-red-900/20 border border-red-500/50 text-red-400 p-4 rounded-xl flex items-center gap-3">
          <AlertTriangle className="w-5 h-5" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {success && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 min-w-[320px] bg-emerald-500 text-black px-6 py-4 rounded-2xl shadow-2xl shadow-emerald-500/40 flex items-center gap-4 animate-in slide-in-from-top-8 duration-500">
          <div className="bg-black/20 p-2 rounded-xl">
            <Check className="w-6 h-6" />
          </div>
          <div>
            <p className="font-black uppercase italic tracking-tighter text-sm">Operação Registrada</p>
            <p className="text-[11px] font-bold opacity-80 leading-none mt-1">{success}</p>
          </div>
        </div>
      )}

      {mode === 'manual' ? (
        <form onSubmit={handleSubmit} className="space-y-6">

        {/* --- LINHA 1, 2 e 3 (Grid de 3 Colunas) --- */}
        <div className="bg-[#13171f] border border-white/5 rounded-2xl p-6">

          {/* Linha 1 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Ativo *</label>
              <input required name="ativo" value={formData.ativo} onChange={handleChange} placeholder="Ex: EURUSD, BTC" className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Tipo</label>
              <select name="tipo" value={formData.tipo} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none">
                <option value="Long">Long</option>
                <option value="Short">Short</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Setup</label>
              <input type="text" name="setup" value={formData.setup} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none" placeholder="Ex: SMT, FVG, Breakout" />
            </div>
          </div>

          {/* Linha 2 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">PnL Bruto ($) *</label>
              <input required type="number" step="any" name="pnl_bruto" value={formData.pnl_bruto} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white font-bold focus:ring-1 focus:ring-emerald-500 outline-none" placeholder="0.00" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Taxas / Fees ($)</label>
              <input type="number" step="any" min="0" name="taxas_fees" value={formData.taxas_fees} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-slate-400 focus:ring-1 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Data</label>
              <input type="date" name="data" value={formData.data} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none" />
            </div>
          </div>

          {/* Linha 3 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Motivo do Stop</label>
              <select name="motivo_stop" value={formData.motivo_stop} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none">
                {MOTIVOS_STOP.map(m => <option key={m} value={m}>{m || 'Selecione...'}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Erro Comum</label>
              <select name="erro_comum" value={formData.erro_comum} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none">
                {ERROS_COMUNS.map(e => <option key={e} value={e}>{e || 'Selecione...'}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2" title="Ásia: 20:00 - 04:00 (BRT) | Europa: 04:00 - 10:00 (BRT) | NY: 10:00 - 18:00 (BRT)">
                Sessão <span className="text-[10px] text-gray-500 lowercase font-normal">(Passe o mouse)</span>
              </label>
              <select name="session" value={formData.session} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none">
                {SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* --- MÉTRICAS DE PREÇO (MFE/MAE) --- */}
        <div className="bg-[#13171f] border border-white/5 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
            <Activity className="text-orange-500 w-5 h-5" /> Métricas de Preço
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2" title="Avanço máximo a favor (em R)">MFE (MÁX. Run-up em RR)</label>
              <input type="number" step="0.1" name="mfe" value={formData.mfe} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none" placeholder="Ex: 2.5" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2" title="Recuo máximo contra (em R) - Somente para trades vencedores">MAE (Máx. Drawdown contra)</label>
              <input type="number" step="0.1" name="mae" value={formData.mae} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none" placeholder="Ex: 61.8" />
              <p className="text-[10px] text-gray-500 mt-1">* Enviado apenas se o PnL Bruto for positivo.</p>
            </div>
          </div>
        </div>

        {/* --- PSICOLOGIA --- */}
        <div className="bg-[#13171f] border border-white/5 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
            <BrainCircuit className="text-blue-500 w-5 h-5" /> Psicologia e Auditoria
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Sentimento</label>
              <select name="sentimento" value={formData.sentimento} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none">
                {SENTIMENTOS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Checklist Operacional (1-8)</label>
              <input type="number" min="1" max="8" name="checklist_score" value={formData.checklist_score} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none" />
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Lição / Observação</label>
              <textarea
                name="licao_do_dia"
                value={formData.licao_do_dia}
                onChange={handleChange}
                rows={4}
                className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-blue-500 outline-none resize-none"
                placeholder="O que aprendeu com esse trade?"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Link da Imagem</label>
              <input type="url" name="imagem_url" value={formData.imagem_url} onChange={handleChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-emerald-500 outline-none" placeholder="https://..." />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-premium text-dark font-black uppercase tracking-widest italic py-4 rounded-xl hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20 disabled:opacity-50"
        >
          {loading ? (
            <><Loader2 className="w-6 h-6 animate-spin" /> Registrando no TT Terminal...</>
          ) : (
            <><Check className="w-6 h-6" />Lançar Trade</>
          )}
        </button>

        </form>
      ) : (
        /* --- API INTEGRATION VIEW --- */
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="bg-[#13171f] border border-white/5 rounded-3xl p-10 text-center relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-1/2 bg-blue-500/10 blur-[120px] pointer-events-none" />
            
            <div className="relative z-10 max-w-2xl mx-auto">
              <div className="inline-flex p-4 bg-blue-500/10 rounded-2xl mb-6">
                <Cpu className="w-12 h-12 text-blue-500 animate-pulse" />
              </div>
              <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter mb-4">
                Sincronização Automática
              </h2>
              <p className="text-slate-400 text-lg mb-10 leading-relaxed">
                Estamos trabalhando arduamente para integrar o <span className="text-white font-bold italic">TT Terminal</span> diretamente com suas corretoras favoritas. Em breve, seus trades aparecerão aqui automaticamente via API.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {BROKERS.map((broker) => (
                  <div 
                    key={broker.name}
                    className="bg-[#0e1117] border border-white/5 p-6 rounded-2xl group hover:border-blue-500/30 transition-all duration-500"
                  >
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center overflow-hidden group-hover:scale-110 transition-transform duration-500">
                        <Globe className="w-6 h-6 text-slate-500" />
                      </div>
                      <div className="text-center">
                        <p className="text-white font-black uppercase italic tracking-tighter">{broker.name}</p>
                        <p className="text-[10px] text-slate-500 font-bold uppercase mt-1">{broker.category}</p>
                      </div>
                      <div className="px-3 py-1 bg-orange-500/10 border border-orange-500/20 rounded-full">
                        <span className="text-[9px] font-black text-orange-500 uppercase tracking-widest italic">Integração em progresso</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LancarTrade;
