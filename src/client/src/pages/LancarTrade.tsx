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
  Smartphone,
  ShieldAlert,
  BookOpen,
  Upload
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
  const [mode, setMode] = useState<'manual' | 'csv' | 'api'>('manual');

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

  // API Integration States
  const [apiFormData, setApiFormData] = useState({
    api_key: "",
    api_secret: "",
    alias: "",
    linked_account_id: "",
    start_date: "",
    end_date: ""
  });
  const [savedCredentials, setSavedCredentials] = useState<any[]>([]);
  const [syncStatus, setSyncStatus] = useState<{ success?: boolean; count?: number; message?: string } | null>(null);

  // CSV Import States
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvSubAccountId, setCsvSubAccountId] = useState(activeAccountId || "");
  const [dragActive, setDragActive] = useState(false);
  const [csvImportResult, setCsvImportResult] = useState<{ success?: boolean; count?: number; message?: string } | null>(null);

  // Synchronize csvSubAccountId with activeAccountId
  useEffect(() => {
    if (activeAccountId) {
      setCsvSubAccountId(activeAccountId);
    }
  }, [activeAccountId]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith('.csv')) {
        setCsvFile(file);
        setError(null);
      } else {
        setError("Por favor, envie apenas arquivos no formato CSV.");
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.name.endsWith('.csv')) {
        setCsvFile(file);
        setError(null);
      } else {
        setError("Por favor, envie apenas arquivos no formato CSV.");
      }
    }
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setCsvImportResult(null);
    setLoading(true);

    if (!csvSubAccountId) {
      setError("Selecione um portfólio de destino para os trades.");
      setLoading(false);
      return;
    }

    if (!csvFile) {
      setError("Selecione ou arraste um arquivo CSV para importar.");
      setLoading(false);
      return;
    }

    const formDataObj = new FormData();
    formDataObj.append("file", csvFile);
    formDataObj.append("sub_account_id", csvSubAccountId);

    try {
      const res = await axios.post('/api/v1/trades/import-csv', formDataObj, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        }
      });

      if (res.data.status === 'success') {
        const count = res.data.imported_count;
        setCsvImportResult({
          success: true,
          count,
          message: `Sucesso! ${count} trades foram importados para o seu diário.`
        });
        setSuccess(`${count} trades importados com sucesso!`);
        setCsvFile(null);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || "Erro ao processar o arquivo CSV. Verifique a estrutura das colunas.");
    } finally {
      setLoading(false);
    }
  };

  // Load existing credentials on mount or mode change
  useEffect(() => {
    if (mode === 'api' && token) {
      axios.get('/api/v1/integrations/bybit/credentials', {
        headers: { Authorization: `Bearer ${token}` }
      }).then(res => {
        const dataToMap = Array.isArray(res.data) ? res.data : [];
        setSavedCredentials(dataToMap);
        if (dataToMap.length > 0) {
          // If there's a match for current active account, pre-fill it
          const match = dataToMap.find((c: any) => c.linked_account_id === activeAccountId);
          const latest = match || dataToMap[0];
          setApiFormData(prev => ({
            ...prev,
            api_key: latest.api_key,
            alias: latest.alias,
            linked_account_id: latest.linked_account_id || activeAccountId || ""
          }));
        }
      }).catch(console.error);
    }
  }, [mode, token, activeAccountId]);

  const handleApiChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name === 'linked_account_id') {
      const match = savedCredentials.find(c => c.linked_account_id === value);
      const accountName = accounts.find(a => a.id === value)?.nome || "";
      
      setApiFormData(prev => ({
        ...prev,
        linked_account_id: value,
        alias: accountName, // Use account name as alias
        api_key: match ? match.api_key : "",
        api_secret: "" // Always clear secret for security/re-entry
      }));
    } else {
      setApiFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSyncTrades = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSyncStatus(null);
    setLoading(true);

    if (!apiFormData.linked_account_id) {
      setError("Selecione uma conta de destino para os trades.");
      setLoading(false);
      return;
    }

    try {
      // 1. Salvar credenciais e vínculo
      await axios.post('/api/v1/integrations/bybit/credentials', {
        api_key: apiFormData.api_key,
        api_secret: apiFormData.api_secret,
        alias: apiFormData.alias,
        linked_account_id: apiFormData.linked_account_id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // 2. Sincronizar
      const response = await axios.post('/api/v1/integrations/bybit/sync', {
        alias: apiFormData.alias,
        target_account_id: apiFormData.linked_account_id,
        start_date: apiFormData.start_date || null,
        end_date: apiFormData.end_date || null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.status === 'success') {
        setSyncStatus({ 
          success: true, 
          count: response.data.imported_count,
          message: `${response.data.imported_count} trades sincronizados com sucesso!`
        });
        setSuccess(`${response.data.imported_count} trades da Bybit sincronizados!`);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || "Falha na sincronização via API.");
    } finally {
      setLoading(false);
    }
  };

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
              : mode === 'csv'
                ? 'Importe em lote arquivos de exportação de Paper Trading do TradingView.'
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
            onClick={() => setMode('csv')}
            className={`px-6 py-2.5 rounded-lg text-xs font-black uppercase tracking-widest transition-all duration-300 flex items-center gap-2 ${
              mode === 'csv' 
                ? 'bg-orange-500 text-black shadow-lg shadow-orange-500/20' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Upload className="w-4 h-4" />
            Importar CSV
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
      ) : mode === 'csv' ? (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="bg-[#13171f] border border-white/5 rounded-3xl p-8 md:p-12">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center gap-6 mb-10">
                <div className="p-4 bg-orange-500/10 rounded-2xl">
                  <Upload className="w-10 h-10 text-orange-500" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">
                    Importar Histórico via CSV
                  </h2>
                  <p className="text-slate-400 text-sm">Carregue o arquivo de exportação de Paper Trading do TradingView para processamento em lote.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 space-y-8">
                  <form onSubmit={handleImportCsv} className="space-y-6">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Conta / Portfólio de Destino</label>
                      <select 
                        required 
                        value={csvSubAccountId} 
                        onChange={(e) => setCsvSubAccountId(e.target.value)}
                        className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-orange-500 outline-none"
                      >
                        <option value="">Selecione o Portfólio...</option>
                        {accounts.map(acc => (
                          <option key={acc.id} value={acc.id}>{acc.nome}</option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-500 mt-2 italic">
                        * Os trades importados serão vinculados a esta subconta.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Arquivo CSV</label>
                      <div 
                        onDragEnter={handleDrag}
                        onDragOver={handleDrag}
                        onDragLeave={handleDrag}
                        onDrop={handleDrop}
                        className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center transition-all cursor-pointer ${
                          dragActive 
                            ? 'border-orange-500 bg-orange-500/5' 
                            : csvFile 
                              ? 'border-emerald-500 bg-emerald-500/5' 
                              : 'border-white/10 hover:border-orange-500/50 bg-[#0e1117]'
                        }`}
                      >
                        <input 
                          type="file" 
                          id="csv-file-upload" 
                          accept=".csv"
                          onChange={handleFileChange}
                          className="hidden" 
                        />
                        <label htmlFor="csv-file-upload" className="cursor-pointer flex flex-col items-center justify-center text-center w-full h-full">
                          {csvFile ? (
                            <>
                              <Check className="w-12 h-12 text-emerald-500 mb-4 animate-bounce" />
                              <span className="text-white font-bold text-sm block mb-1">{csvFile.name}</span>
                              <span className="text-slate-400 text-xs">{(csvFile.size / 1024).toFixed(2)} KB • Clique para alterar</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-12 h-12 text-slate-500 mb-4 group-hover:text-orange-500 transition-colors" />
                              <span className="text-slate-300 font-medium text-sm block mb-1">Arraste e solte seu CSV aqui</span>
                              <span className="text-slate-500 text-xs">ou clique para navegar no computador</span>
                            </>
                          )}
                        </label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !csvFile}
                      className="w-full bg-orange-500 text-black font-black uppercase tracking-widest italic py-4 rounded-xl hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 shadow-xl shadow-orange-500/20 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <><Loader2 className="w-6 h-6 animate-spin" /> Importando e catalogando...</>
                      ) : (
                        <><Check className="w-5 h-5" />Iniciar Importação</>
                      )}
                    </button>
                  </form>

                  {csvImportResult?.success && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-2xl flex items-center gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <div className="bg-emerald-500 p-2 rounded-xl">
                        <Check className="w-6 h-6 text-black" />
                      </div>
                      <div>
                        <p className="text-white font-bold">{csvImportResult.message}</p>
                        <p className="text-emerald-500/60 text-xs">Todos os dados técnicos foram cadastrados de forma automatizada no Firestore.</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div className="bg-white/5 border border-white/10 p-6 rounded-2xl">
                    <h4 className="text-white font-black uppercase italic tracking-tighter text-sm mb-4">Modelo Recomendado</h4>
                    <p className="text-xs text-slate-400 mb-4 leading-relaxed">
                      Seu arquivo CSV deve conter pelo menos as seguintes colunas obrigatórias com os cabeçalhos exatos:
                    </p>
                    <div className="space-y-2 text-[11px] font-mono text-slate-300">
                      <div className="bg-[#0e1117] p-2 rounded border border-white/5">
                        Tempo
                      </div>
                      <div className="bg-[#0e1117] p-2 rounded border border-white/5">
                        PnL realizado (valor)
                      </div>
                      <div className="bg-[#0e1117] p-2 rounded border border-white/5">
                        PnL realizado (moeda)
                      </div>
                      <div className="bg-[#0e1117] p-2 rounded border border-white/5">
                        Ação
                      </div>
                    </div>
                  </div>

                  <div className="bg-orange-500/5 border border-orange-500/20 p-6 rounded-2xl">
                    <h4 className="text-orange-500 font-black uppercase italic tracking-tighter text-sm mb-4">Regras de Catalogação</h4>
                    <ul className="text-xs text-slate-400 space-y-3 leading-relaxed">
                      <li>• <strong className="text-white">Ativos:</strong> Extraídos via regex da coluna <em>Ação</em> (ex: <code>FX:NZDUSD</code> vira <code>NZDUSD</code>).</li>
                      <li>• <strong className="text-white">Direção:</strong> Identificada por palavras-chave (<code>long</code> / <code>short</code>) na descrição da ação.</li>
                      <li>• <strong className="text-white">Sessões:</strong> Calculadas automaticamente conforme o horário do trade (Londres das 02h-09h, NY das 09h-17h, restante Ásia).</li>
                      <li>• <strong className="text-white">Evitar duplicados:</strong> O sistema rejeita automaticamente entradas idênticas que compartilham o mesmo par (ativo), PnL e data precisa.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="bg-[#13171f] border border-white/5 rounded-3xl p-8 md:p-12">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center gap-6 mb-10">
                <div className="p-4 bg-blue-500/10 rounded-2xl">
                  <Cpu className="w-10 h-10 text-blue-500" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">
                    Configuração Bybit API V5
                  </h2>
                  <p className="text-slate-400 text-sm">Preencha suas chaves para importar trades automaticamente.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 space-y-8">
                  <form onSubmit={handleSyncTrades} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Conta / Portfólio de Destino</label>
                        <select 
                          required 
                          name="linked_account_id" 
                          value={apiFormData.linked_account_id} 
                          onChange={handleApiChange}
                          className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-blue-500 outline-none"
                        >
                          <option value="">Selecione o Portfólio...</option>
                          {accounts.map(acc => (
                            <option key={acc.id} value={acc.id}>{acc.nome}</option>
                          ))}
                        </select>
                        <p className="text-[10px] text-slate-500 mt-2 italic">
                          * As chaves de API serão vinculadas permanentemente a este portfólio.
                        </p>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">API Key</label>
                        <input required name="api_key" value={apiFormData.api_key} onChange={handleApiChange} placeholder="Chave da Bybit" className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-blue-500 outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">API Secret</label>
                        <input required type="password" name="api_secret" value={apiFormData.api_secret} onChange={handleApiChange} placeholder="Secret da Bybit" className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-blue-500 outline-none" />
                      </div>
                    </div>

                    <div className="pt-6 border-t border-white/5">
                      <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-2">
                        <Activity className="w-4 h-4" /> Período de Sincronização
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Data Inicial</label>
                          <input type="date" name="start_date" value={apiFormData.start_date} onChange={handleApiChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-blue-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Data Final</label>
                          <input type="date" name="end_date" value={apiFormData.end_date} onChange={handleApiChange} className="w-full bg-[#0e1117] border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-1 focus:ring-blue-500 outline-none" />
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-blue-600 text-white font-black uppercase tracking-widest italic py-4 rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 shadow-xl shadow-blue-500/20 disabled:opacity-50"
                    >
                      {loading ? (
                        <><Loader2 className="w-6 h-6 animate-spin" /> Sincronizando com Bybit...</>
                      ) : (
                        <><LinkIcon className="w-5 h-5" />Sincronizar Trades</>
                      )}
                    </button>
                  </form>

                  {syncStatus?.success && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-2xl flex items-center gap-4">
                      <div className="bg-emerald-500 p-2 rounded-xl">
                        <Check className="w-6 h-6 text-black" />
                      </div>
                      <div>
                        <p className="text-white font-bold">{syncStatus.message}</p>
                        <p className="text-emerald-500/60 text-xs">Seus trades foram importados para a conta ativa.</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div className="bg-orange-500/5 border border-orange-500/20 p-6 rounded-2xl">
                    <div className="flex items-center gap-3 mb-4">
                      <ShieldAlert className="w-5 h-5 text-orange-500" />
                      <h4 className="text-orange-500 font-black uppercase italic tracking-tighter text-sm">Segurança</h4>
                    </div>
                    <ul className="text-xs text-slate-400 space-y-3 leading-relaxed">
                      <li>• Crie sua API Key na Bybit com permissão apenas de <strong className="text-white">Leitura (Read-Only)</strong>.</li>
                      <li>• Nunca dê permissão de <strong className="text-red-500">Saque (Withdraw)</strong> ou <strong className="text-red-500">Transferência</strong>.</li>
                      <li>• O TT Terminal utiliza suas chaves apenas para ler o histórico de execuções finalizadas.</li>
                    </ul>
                  </div>

                  <div className="bg-white/5 border border-white/10 p-6 rounded-2xl">
                    <h4 className="text-white font-black uppercase italic tracking-tighter text-sm mb-4">Brokers Disponíveis</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                        <span className="text-white text-xs font-bold">Bybit V5</span>
                        <span className="bg-blue-500 text-white text-[8px] font-black px-2 py-0.5 rounded uppercase tracking-widest">Ativo</span>
                      </div>
                      {['Binance', 'OKX', 'BitGet'].map(b => (
                        <div key={b} className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-xl opacity-40">
                          <span className="text-slate-400 text-xs font-bold">{b}</span>
                          <span className="text-[8px] font-black uppercase tracking-widest italic">Em breve</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LancarTrade;
