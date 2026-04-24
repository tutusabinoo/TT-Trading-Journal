import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { 
  Settings, 
  User, 
  Wallet, 
  ShieldAlert, 
  Plus, 
  Trash2, 
  Save, 
  Loader2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

const SettingsPage = () => {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  
  const [config, setConfig] = useState({
    nome: '',
    share_with_mentors: false,
    rules: {} as Record<string, string>
  });
  
  const [accounts, setAccounts] = useState<any[]>([]);
  const [newAccount, setNewAccount] = useState({
    nome: '',
    tamanho_banca_usd: 10000,
    risco_pct: 1
  });
  const [newRule, setNewRule] = useState({ motivo: '', acao: '' });

  useEffect(() => {
    if (user && token) {
      loadData();
    }
  }, [user, token]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [configRes, accountsRes] = await Promise.all([
        api.get('/config/me'),
        api.get('/config/accounts')
      ]);
      setConfig({
        nome: configRes.data.nome || '',
        share_with_mentors: configRes.data.share_with_mentors || false,
        rules: configRes.data.rules || {}
      });
      setAccounts(accountsRes.data || []);
    } catch (error) {
      console.error("Erro ao carregar configurações:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    try {
      setSaving(true);
      await api.post('/config/me', config);
      setMessage('Configurações salvas com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error("Erro ao salvar:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleAddAccount = async () => {
    if (!newAccount.nome) return;
    try {
      await api.post('/config/accounts', newAccount);
      loadData();
      setNewAccount({ nome: '', tamanho_banca_usd: 10000, risco_pct: 1 });
    } catch (error) {
      console.error("Erro ao adicionar conta:", error);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    try {
      await api.delete(`/config/accounts/${id}`);
      loadData();
    } catch (error) {
      console.error("Erro ao deletar conta:", error);
    }
  };

  const handleAddRule = () => {
    if (!newRule.motivo || !newRule.acao) return;
    setConfig(prev => ({
      ...prev,
      rules: { ...prev.rules, [newRule.motivo]: newRule.acao }
    }));
    setNewRule({ motivo: '', acao: '' });
  };

  const handleDeleteRule = (motivo: string) => {
    const newRules = { ...config.rules };
    delete newRules[motivo];
    setConfig(prev => ({ ...prev, rules: newRules }));
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-emerald-400 gap-4">
        <Loader2 className="w-12 h-12 animate-spin" />
        <span className="text-xl font-black italic uppercase tracking-widest animate-pulse">Sincronizando Preferências...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 animate-in fade-in duration-500 pb-20">
      <div className="flex items-center justify-between mb-12">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 rounded-2xl">
            <Settings className="w-8 h-8 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Configurações</h1>
            <p className="text-gray-500 font-medium mt-1">Personalize seu ambiente e regras de disciplina.</p>
          </div>
        </div>
        
        {message && (
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs font-bold animate-in bounce-in">
            <CheckCircle2 className="w-4 h-4" /> {message}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Profile Section */}
        <div className="bg-white/5 border border-white/5 rounded-[40px] p-8 backdrop-blur-sm">
          <h3 className="text-white font-black uppercase italic tracking-widest text-sm mb-8 flex items-center gap-3">
            <User className="w-5 h-5 text-emerald-400" /> Perfil do Trader
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">Nome de Exibição</label>
              <input 
                type="text" 
                value={config.nome}
                onChange={(e) => setConfig(prev => ({...prev, nome: e.target.value}))}
                className="w-full bg-[#0e1117] border border-white/10 rounded-2xl p-4 text-white outline-none focus:border-emerald-500/30 transition-all"
              />
            </div>
            <div className="flex flex-col justify-center">
              <label className="flex items-center gap-3 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={config.share_with_mentors}
                  onChange={(e) => setConfig(prev => ({...prev, share_with_mentors: e.target.checked}))}
                  className="w-5 h-5 rounded-lg bg-[#0e1117] border-white/10 text-emerald-500 focus:ring-0 focus:ring-offset-0"
                />
                <span className="text-sm font-bold text-gray-300 group-hover:text-white transition-colors">Compartilhar dados com Mentores</span>
              </label>
              <p className="text-[10px] text-gray-600 mt-2 ml-8 uppercase font-medium">Isso permite que administradores visualizem seu progresso técnico.</p>
            </div>
          </div>
        </div>

        {/* Accounts Management */}
        <div className="bg-white/5 border border-white/5 rounded-[40px] p-8 backdrop-blur-sm">
          <h3 className="text-white font-black uppercase italic tracking-widest text-sm mb-8 flex items-center gap-3">
            <Wallet className="w-5 h-5 text-emerald-400" /> Gestão de Contas Operacionais
          </h3>
          
          <div className="space-y-4 mb-8">
            {accounts.map(acc => (
              <div key={acc.id} className="flex items-center justify-between p-5 bg-[#0e1117] border border-white/5 rounded-2xl">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-white uppercase italic tracking-wider">{acc.nome}</div>
                    <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">
                      Banca: ${acc.tamanho_banca_usd} • Risco: {acc.risco_pct}%
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => handleDeleteAccount(acc.id)}
                  className="p-3 text-gray-600 hover:text-red-400 hover:bg-red-400/5 rounded-xl transition-all"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-[#0e1117] p-6 rounded-3xl border border-white/5">
             <div className="md:col-span-1 space-y-2">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">Nome Conta</label>
                <input 
                  type="text" 
                  placeholder="Ex: KuCoin Perp"
                  value={newAccount.nome}
                  onChange={(e) => setNewAccount(prev => ({...prev, nome: e.target.value}))}
                  className="w-full bg-white/5 border border-white/5 rounded-xl p-3 text-xs text-white outline-none focus:border-emerald-500/20"
                />
             </div>
             <div className="md:col-span-1 space-y-2">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">Banca Inicial ($)</label>
                <input 
                  type="number" 
                  placeholder="Ex: 5000"
                  value={newAccount.tamanho_banca_usd}
                  onChange={(e) => setNewAccount(prev => ({...prev, tamanho_banca_usd: Number(e.target.value)}))}
                  className="w-full bg-white/5 border border-white/5 rounded-xl p-3 text-xs text-white outline-none focus:border-[#60B4FF]/20"
                />
             </div>
             <div className="md:col-span-1 space-y-2">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">Risco por Trade (%)</label>
                <input 
                  type="number" 
                  step="0.1"
                  placeholder="Ex: 1.0"
                  value={newAccount.risco_pct}
                  onChange={(e) => setNewAccount(prev => ({...prev, risco_pct: Number(e.target.value)}))}
                  className="w-full bg-white/5 border border-white/5 rounded-xl p-3 text-xs text-white outline-none focus:border-[#60B4FF]/20"
                />
             </div>
             <div className="md:col-span-1 flex items-end">
                <button 
                  onClick={handleAddAccount}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-[#60B4FF] text-[#0e1117] font-black uppercase text-xs tracking-widest rounded-xl hover:bg-[#72c1ff] transition-all"
                >
                  <Plus className="w-4 h-4" /> Adicionar
                </button>
             </div>
          </div>

          <div className="mt-4 p-4 bg-[#60B4FF]/5 border border-[#60B4FF]/10 rounded-2xl flex justify-between items-center">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Valor Estimado de 1R:</span>
            <span className="text-lg font-black italic text-[#60B4FF]">
              ${((newAccount.tamanho_banca_usd * newAccount.risco_pct) / 100).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Discipline Rules Section */}
        <div className="bg-white/5 border border-white/5 rounded-[40px] p-8 backdrop-blur-sm">
          <h3 className="text-white font-black uppercase italic tracking-widest text-sm mb-8 flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400" /> Motor de Disciplina (Penitências)
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="bg-amber-500/5 border border-amber-500/10 rounded-2xl p-6 mb-6">
                <div className="flex items-center gap-3 text-amber-400 font-bold text-xs uppercase tracking-widest mb-3">
                  <AlertCircle className="w-4 h-4" /> Como funciona?
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed font-medium">
                  Mapeie seus erros recorrentes (Motivos de Stop) para ações corretivas imediatas. 
                  Ao lançar um trade com este motivo, o sistema aplicará a penitência automaticamente.
                </p>
              </div>

              {Object.entries(config.rules || {}).map(([motivo, acao]) => (
                <div key={motivo} className="flex items-center justify-between p-4 bg-[#0e1117] border border-white/5 rounded-2xl group">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-rose-400 uppercase italic tracking-widest">{motivo}</div>
                    <div className="text-xs text-white font-medium mt-1 truncate">{acao}</div>
                  </div>
                  <button 
                    onClick={() => handleDeleteRule(motivo)}
                    className="p-2 text-gray-800 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-6 bg-[#0e1117] p-8 rounded-3xl border border-white/5 h-fit">
              <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-2">Criar Nova Regra</h4>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">Causa do Stop</label>
                  <input 
                    type="text" 
                    placeholder="Ex: FOMO / Overtrading"
                    value={newRule.motivo}
                    onChange={(e) => setNewRule(prev => ({...prev, motivo: e.target.value}))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white outline-none focus:border-amber-500/30"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest ml-1">Ação Corretiva (Ação)</label>
                  <textarea 
                    placeholder="Ex: Ficar 24h sem abrir o gráfico e revisar teoria."
                    rows={3}
                    value={newRule.acao}
                    onChange={(e) => setNewRule(prev => ({...prev, acao: e.target.value}))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white outline-none focus:border-amber-500/30 resize-none"
                  ></textarea>
                </div>
                <button 
                  onClick={handleAddRule}
                  className="w-full flex items-center justify-center gap-2 py-4 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 font-bold uppercase text-xs tracking-widest rounded-2xl transition-all border border-amber-500/20"
                >
                  <Plus className="w-4 h-4" /> Adicionar Regra
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Global Save Button */}
        <div className="bg-[#0e1117] p-8 rounded-[40px] border border-emerald-500/20 flex flex-col items-center justify-center text-center gap-4">
          <p className="text-gray-500 text-xs font-bold uppercase tracking-widest">É necessário salvar para aplicar as alterações de Perfil e Regras.</p>
          <button 
            onClick={handleSaveConfig}
            disabled={saving}
            className="flex items-center gap-3 px-12 py-5 bg-emerald-500 text-dark font-black uppercase tracking-[0.2em] rounded-3xl hover:bg-emerald-400 transition-all shadow-2xl shadow-emerald-500/20 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            Salvar Tudo
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
