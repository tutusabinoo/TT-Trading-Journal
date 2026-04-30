import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useAccounts } from '../contexts/AccountContext';
import { 
  Settings, 
  Wallet, 
  ShieldAlert, 
  Plus, 
  Trash2, 
  Save, 
  Loader2,
  CheckCircle2,
  Share2,
  ChevronDown,
  ChevronUp,
  UserPlus,
  ShieldCheck,
  XCircle
} from 'lucide-react';

const ADMIN_EMAIL = "arthursabino08@gmail.com";
const MOTIVOS_STOP = ["Stop de jogo", "Erro técnico/de leitura", "Erro de disciplina"];

const SettingsPage = () => {
  const { user } = useAuth();
  const { accounts, refreshAccounts } = useAccounts();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  
  const [config, setConfig] = useState({
    nome: '',
    share_with_mentors: false,
    rules: {} as Record<string, string>
  });

  const [newAccount, setNewAccount] = useState({
    nome: '',
    tamanho_banca_usd: 10000,
    risco_pct: 1.0,
    print_obrigatorio: "Não"
  });

  const [expandedAccount, setExpandedAccount] = useState<string | null>(null);
  const [editingAccounts, setEditingAccounts] = useState<Record<string, any>>({});

  // Admin states
  const [inviteData, setInviteData] = useState({ nome: '', email: '' });
  const [mentors, setMentors] = useState<any[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);

  useEffect(() => {
    if (user) {
      loadConfig();
      if (user.email === ADMIN_EMAIL) {
        loadMentors();
      }
    }
  }, [user]);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const res = await api.get('/config/me');
      setConfig({
        nome: res.data.nome || '',
        share_with_mentors: res.data.share_with_mentors || false,
        rules: res.data.rules || {}
      });
    } catch (error) {
      console.error("Erro ao carregar config:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadMentors = async () => {
    try {
      const res = await api.get('/config/mentors');
      setMentors(res.data || []);
    } catch (error) {
      console.error("Erro ao carregar mentores:", error);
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
      setError('Erro ao salvar configurações.');
      setTimeout(() => setError(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleAddAccount = async () => {
    if (!newAccount.nome.trim()) {
      setError('Informe um nome para a conta.');
      return;
    }
    try {
      setSaving(true);
      await api.post('/config/accounts', newAccount);
      await refreshAccounts();
      setNewAccount({ nome: '', tamanho_banca_usd: 10000, risco_pct: 1.0, print_obrigatorio: "Não" });
      setMessage('Conta criada com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error("Erro ao adicionar conta:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateAccount = async (id: string) => {
    const data = editingAccounts[id];
    if (!data) return;
    try {
      setSaving(true);
      await api.put(`/config/accounts/${id}`, data);
      await refreshAccounts();
      setMessage('Conta atualizada!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error("Erro ao atualizar conta:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (id: string, nome: string) => {
    if (!confirm(`Tem certeza que deseja excluir permanentemente a conta "${nome}"?`)) return;
    try {
      setSaving(true);
      await api.delete(`/config/accounts/${id}`);
      await refreshAccounts();
      setMessage('Conta excluída.');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error("Erro ao deletar conta:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteData.email || !inviteData.nome) return;
    try {
      setAdminLoading(true);
      await api.post('/config/invite', inviteData);
      setInviteData({ nome: '', email: '' });
      setMessage('Convite enviado!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error: any) {
      setError(error.response?.data?.detail || 'Erro ao enviar convite.');
      setTimeout(() => setError(''), 3000);
    } finally {
      setAdminLoading(false);
    }
  };

  const handleRevokeMentor = async (email: string) => {
    if (!confirm(`Revogar acesso de mentor para ${email}?`)) return;
    try {
      setAdminLoading(true);
      await api.delete(`/config/mentors/${email}`);
      loadMentors();
      setMessage('Acesso revogado.');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error("Erro ao revogar:", error);
    } finally {
      setAdminLoading(false);
    }
  };

  const handlePromoteMentor = async (email: string) => {
    try {
      setAdminLoading(true);
      await api.post('/config/mentors/promote', { email });
      loadMentors();
      setMessage('Mentor promovido!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error: any) {
      setError(error.response?.data?.detail || 'Erro ao promover.');
      setTimeout(() => setError(''), 3000);
    } finally {
      setAdminLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-[#60B4FF] gap-4">
        <Loader2 className="w-12 h-12 animate-spin" />
        <span className="text-xl font-black italic uppercase tracking-widest animate-pulse">Sincronizando Terminal...</span>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 pt-10 pb-20 animate-in fade-in duration-500">
      <div className="flex items-center justify-between mb-12">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-[#60B4FF]/10 rounded-2xl">
            <Settings className="w-8 h-8 text-[#60B4FF]" />
          </div>
          <div>
            <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Configurações</h1>
            <p className="text-slate-500 font-medium mt-1">Gestão de capital, disciplina e mentoria.</p>
          </div>
        </div>
        
        <div className="flex flex-col gap-2 items-end">
          {message && (
            <div className="flex items-center gap-2 px-4 py-2 bg-[#60B4FF]/10 border border-[#60B4FF]/20 text-[#60B4FF] rounded-xl text-xs font-bold animate-in bounce-in">
              <CheckCircle2 className="w-4 h-4" /> {message}
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 px-4 py-2 bg-red-900/20 border border-red-900/30 text-red-400 rounded-xl text-xs font-bold animate-in bounce-in">
              <XCircle className="w-4 h-4" /> {error}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-12">
        {/* --- 1. GERENCIAR CONTAS --- */}
        <section className="space-y-6">
          <h2 className="text-xl font-black text-white uppercase italic tracking-widest flex items-center gap-3">
            <Wallet className="text-[#60B4FF] w-6 h-6" /> Gerenciar Contas
          </h2>
          
          <div className="space-y-4">
            {accounts.length === 0 ? (
              <div className="p-8 bg-[#60B4FF]/5 border border-[#60B4FF]/10 rounded-[30px] text-center">
                <p className="text-[#60B4FF] font-bold italic tracking-wide">👋 Bem-vindo ao TT Terminal! Crie sua primeira conta abaixo.</p>
              </div>
            ) : (
              accounts.map(acc => {
                const isExpanded = expandedAccount === acc.id;
                const editData = editingAccounts[acc.id] || acc;
                
                return (
                  <div key={acc.id} className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
                    <button 
                      onClick={() => setExpandedAccount(isExpanded ? null : acc.id)}
                      className="w-full p-5 flex items-center justify-between hover:bg-white/5 transition-all"
                    >
                      <div className="flex items-center gap-4 text-left">
                        <div className="w-10 h-10 rounded-xl bg-[#60B4FF]/10 flex items-center justify-center">
                          <Wallet className="w-5 h-5 text-[#60B4FF]" />
                        </div>
                        <div>
                          <div className="text-sm font-black text-white uppercase italic tracking-wider">{acc.nome}</div>
                          <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                            Banca: ${acc.tamanho_banca_usd} • Risco: {acc.risco_pct}%
                          </div>
                        </div>
                      </div>
                      {isExpanded ? <ChevronUp className="text-slate-600" /> : <ChevronDown className="text-slate-600" />}
                    </button>
                    
                    {isExpanded && (
                      <div className="p-6 border-t border-slate-800 bg-black/20 animate-in slide-in-from-top-2 duration-300">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Nome da Conta</label>
                            <input 
                              type="text" 
                              value={editData.nome}
                              onChange={(e) => setEditingAccounts({
                                ...editingAccounts, 
                                [acc.id]: { ...editData, nome: e.target.value }
                              })}
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-[#60B4FF]/30 outline-none transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Tamanho da Banca (USD)</label>
                            <input 
                              type="number" 
                              value={editData.tamanho_banca_usd}
                              onChange={(e) => setEditingAccounts({
                                ...editingAccounts, 
                                [acc.id]: { ...editData, tamanho_banca_usd: Number(e.target.value) }
                              })}
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-[#60B4FF]/30 outline-none transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">% de Risco por Trade</label>
                            <input 
                              type="number" 
                              step="0.1"
                              value={editData.risco_pct}
                              onChange={(e) => setEditingAccounts({
                                ...editingAccounts, 
                                [acc.id]: { ...editData, risco_pct: Number(e.target.value) }
                              })}
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-sm text-white focus:border-[#60B4FF]/30 outline-none transition-all"
                            />
                          </div>
                        </div>
                        
                        <div className="mb-8">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 block">
                            O envio do print dos trades deve ser obrigatório?
                          </label>
                          <div className="flex gap-4">
                            {["Sim", "Não", "Apenas nos trades perdedores"].map(opt => (
                              <label key={opt} className="flex items-center gap-2 cursor-pointer group">
                                <input 
                                  type="radio" 
                                  name={`print_${acc.id}`}
                                  checked={editData.print_obrigatorio === opt}
                                  onChange={() => setEditingAccounts({
                                    ...editingAccounts, 
                                    [acc.id]: { ...editData, print_obrigatorio: opt }
                                  })}
                                  className="hidden"
                                />
                                <div className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                                  editData.print_obrigatorio === opt 
                                    ? 'bg-[#60B4FF]/20 border-[#60B4FF] text-[#60B4FF]' 
                                    : 'bg-slate-900 border-slate-800 text-slate-500 group-hover:border-slate-700'
                                }`}>
                                  {opt}
                                </div>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-between items-center">
                          <button 
                            onClick={() => handleDeleteAccount(acc.id, acc.nome)}
                            className="flex items-center gap-2 px-4 py-2 bg-red-900/50 text-red-400 rounded-xl text-xs font-bold transition-all hover:bg-red-900/70"
                          >
                            <Trash2 className="w-4 h-4" /> Excluir Conta
                          </button>
                          <button 
                            onClick={() => handleUpdateAccount(acc.id)}
                            disabled={saving}
                            className="flex items-center gap-2 px-8 py-2 bg-[#60B4FF] text-slate-900 font-black uppercase text-xs tracking-widest rounded-xl hover:bg-[#72c1ff] transition-all"
                          >
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Atualizar Conta
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* --- 2. CRIAR NOVA CONTA --- */}
        <section className="bg-slate-900 border border-slate-800 rounded-[40px] p-8">
          <h2 className="text-xl font-black text-white uppercase italic tracking-widest flex items-center gap-3 mb-8">
            <Plus className="text-[#60B4FF] w-6 h-6" /> Criar Nova Conta Operacional
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Nome da Conta</label>
              <input 
                type="text" 
                placeholder="Ex: Mesa Prop 1, Conta Pessoal"
                value={newAccount.nome}
                onChange={(e) => setNewAccount({...newAccount, nome: e.target.value})}
                className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white outline-none focus:border-[#60B4FF]/30 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Banca Inicial (USD)</label>
              <input 
                type="number" 
                value={newAccount.tamanho_banca_usd}
                onChange={(e) => setNewAccount({...newAccount, tamanho_banca_usd: Number(e.target.value)})}
                className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white outline-none focus:border-[#60B4FF]/30 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">% Risco Inicial</label>
              <input 
                type="number" 
                step="0.1"
                value={newAccount.risco_pct}
                onChange={(e) => setNewAccount({...newAccount, risco_pct: Number(e.target.value)})}
                className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white outline-none focus:border-[#60B4FF]/30 transition-all"
              />
            </div>
          </div>

          <div className="mb-8">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 block">
              O envio do print dos trades deve ser obrigatório? (Configuração Inicial)
            </label>
            <div className="flex gap-4">
              {["Sim", "Não", "Apenas nos trades perdedores"].map(opt => (
                <label key={opt} className="flex items-center gap-2 cursor-pointer group">
                  <input 
                    type="radio" 
                    checked={newAccount.print_obrigatorio === opt}
                    onChange={() => setNewAccount({...newAccount, print_obrigatorio: opt})}
                    className="hidden"
                  />
                  <div className={`px-6 py-3 rounded-2xl text-xs font-bold transition-all border ${
                    newAccount.print_obrigatorio === opt 
                      ? 'bg-[#60B4FF]/20 border-[#60B4FF] text-[#60B4FF]' 
                      : 'bg-slate-900 border-slate-800 text-slate-500 group-hover:border-slate-700'
                  }`}>
                    {opt}
                  </div>
                </label>
              ))}
            </div>
          </div>

          <button 
            onClick={handleAddAccount}
            disabled={saving}
            className="w-full py-4 bg-[#60B4FF] text-slate-900 font-black uppercase text-sm tracking-widest rounded-2xl hover:bg-[#72c1ff] transition-all flex items-center justify-center gap-3"
          >
            {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />} Criar Conta
          </button>
        </section>

        {/* --- 3. AÇÕES CORRETIVAS --- */}
        <section className="bg-slate-900 border border-slate-800 rounded-[40px] p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-xl font-black text-white uppercase italic tracking-widest flex items-center gap-3">
                <ShieldAlert className="text-amber-500 w-6 h-6" /> Personalização de Ações Corretivas
              </h2>
              <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mt-2">O "Cérebro" da sua disciplina operacional.</p>
            </div>
          </div>

          <div className="space-y-6">
            {MOTIVOS_STOP.map(motivo => (
              <div key={motivo} className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Ação para '{motivo}'</label>
                <textarea 
                  value={config.rules[motivo] || ''}
                  onChange={(e) => setConfig({
                    ...config,
                    rules: { ...config.rules, [motivo]: e.target.value }
                  })}
                  placeholder="Ex: Revisar teoria do setup e ficar 24h fora dos gráficos..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 text-sm text-white outline-none focus:border-amber-500/30 transition-all resize-none min-h-[100px]"
                />
              </div>
            ))}
          </div>
          
          <div className="mt-8 flex items-center justify-between">
            <div className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-2xl max-w-2xl">
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed italic">
                * O conteúdo salvo acima será sugerido pelo IA Mentor sempre que você registrar um stop pelo motivo correspondente.
              </p>
            </div>
            
            <button 
              onClick={handleSaveConfig}
              disabled={saving}
              className="flex items-center gap-3 px-10 py-4 bg-[#60B4FF] text-slate-900 font-black uppercase text-xs tracking-widest rounded-2xl hover:bg-[#72c1ff] transition-all shadow-xl shadow-[#60B4FF]/10 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Salvar Regras Automáticas
            </button>
          </div>
        </section>

        {/* --- 4. PRIVACIDADE E MENTORIA --- */}
        <section className="space-y-12">
          <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8">
            <h2 className="text-xl font-black text-white uppercase italic tracking-widest flex items-center gap-3 mb-8">
              <Share2 className="text-indigo-400 w-6 h-6" /> Privacidade e Mentoria
            </h2>
            
            <label className="flex items-start gap-4 cursor-pointer group p-6 bg-indigo-500/5 border border-indigo-500/10 rounded-3xl transition-all hover:bg-indigo-500/10">
              <input 
                type="checkbox" 
                checked={config.share_with_mentors}
                onChange={(e) => setConfig({...config, share_with_mentors: e.target.checked})}
                className="w-6 h-6 rounded-lg mt-1 bg-slate-900 border-slate-800 text-indigo-500 focus:ring-0"
              />
              <div>
                <span className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors block">
                  Compartilhar meu histórico de trades com mentores para fins didáticos
                </span>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1 block">
                  (Valores financeiros serão ocultados. Mentores verão apenas R, Ativo, Setup e Erros)
                </span>
              </div>
            </label>
          </div>

          {/* ADMIN SECTION */}
          {user?.email === ADMIN_EMAIL && (
            <div className="bg-red-900/5 border border-red-900/10 rounded-[40px] p-8 border-l-4 border-l-red-900">
              <h2 className="text-xl font-black text-white uppercase italic tracking-widest flex items-center gap-3 mb-8">
                <ShieldCheck className="text-red-500 w-6 h-6" /> Gestão de Convites (Apenas Admin)
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-6">
                  <h3 className="text-xs font-black text-white uppercase tracking-[0.2em] mb-4">Novo Trader / Aluno</h3>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Nome do Aluno</label>
                      <input 
                        type="text" 
                        value={inviteData.nome}
                        onChange={(e) => setInviteData({...inviteData, nome: e.target.value})}
                        placeholder="Ex: João Silva"
                        className="w-full bg-black/40 border border-slate-800 rounded-xl p-4 text-sm text-white focus:border-[#60B4FF]/20 outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">E-mail</label>
                      <input 
                        type="email" 
                        value={inviteData.email}
                        onChange={(e) => setInviteData({...inviteData, email: e.target.value})}
                        placeholder="trader@email.com"
                        className="w-full bg-black/40 border border-slate-800 rounded-xl p-4 text-sm text-white focus:border-[#60B4FF]/20 outline-none"
                      />
                    </div>
                    <button 
                      onClick={handleInvite}
                      disabled={adminLoading}
                      className="w-full flex items-center justify-center gap-3 py-4 bg-white text-slate-900 font-black uppercase text-xs tracking-widest rounded-2xl hover:bg-slate-200 transition-all"
                    >
                      {adminLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />} Convidar Trader
                    </button>
                  </div>
                </div>

                <div className="space-y-6">
                  <h3 className="text-xs font-black text-white uppercase tracking-[0.2em] mb-4">Mentores Ativos</h3>
                  <div className="space-y-3">
                    {mentors.filter(m => m.email !== ADMIN_EMAIL).length === 0 ? (
                      <p className="text-xs text-slate-600 italic">Nenhum mentor adicional cadastrado.</p>
                    ) : (
                      mentors.filter(m => m.email !== ADMIN_EMAIL).map(m => (
                        <div key={m.email} className="flex items-center justify-between p-4 bg-black/40 border border-slate-800 rounded-2xl">
                          <div>
                            <div className="text-xs font-bold text-white">{m.nome || 'Mentor'}</div>
                            <div className="text-[10px] text-slate-600 font-medium">{m.email}</div>
                          </div>
                          <button 
                            onClick={() => handleRevokeMentor(m.email)}
                            className="p-2 bg-red-900/30 text-red-400 hover:bg-red-900/50 rounded-lg transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))
                    )}
                    
                    <div className="pt-4 mt-4 border-t border-slate-800">
                      <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">Promover Usuário Existente</h4>
                      <div className="flex gap-2">
                        <input 
                          type="email" 
                          id="promote-email"
                          placeholder="email@trader.com"
                          className="flex-1 bg-black/20 border border-slate-800 rounded-xl px-4 text-xs text-white outline-none"
                        />
                        <button 
                          onClick={() => {
                            const email = (document.getElementById('promote-email') as HTMLInputElement).value;
                            if (email) handlePromoteMentor(email);
                          }}
                          className="px-4 py-2 bg-red-900/20 text-red-400 border border-red-900/30 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-900/40 transition-all"
                        >
                          Promover
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* --- GLOBAL SAVE (Optional duplicated button for UX) --- */}
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
          <button 
            onClick={handleSaveConfig}
            disabled={saving}
            className="flex items-center gap-3 px-12 py-5 bg-[#60B4FF] text-slate-900 font-black uppercase tracking-[0.2em] rounded-full hover:bg-[#72c1ff] transition-all shadow-2xl shadow-[#60B4FF]/40 disabled:opacity-50"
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
