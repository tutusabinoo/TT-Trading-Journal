import React, { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { 
  PlusSquare, 
  Search, 
  Calendar, 
  DollarSign, 
  FileText,
  Loader2,
  CheckCircle,
  Coins
} from 'lucide-react';

const HodlerLaunch = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    ativo: '',
    quantidade: '',
    preco_entrada: '',
    valor_investido: '',
    tipo: 'BUY' as 'BUY' | 'SELL',
    data: new Date().toISOString().split('T')[0],
    notas: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
        const newData = { ...prev, [name]: value };
        // Auto-calculate valor_investido if qté and price are present
        if (name === 'quantidade' || name === 'preco_entrada') {
           const q = parseFloat(name === 'quantidade' ? value : newData.quantidade);
           const p = parseFloat(name === 'preco_entrada' ? value : newData.preco_entrada);
           if (!isNaN(q) && !isNaN(p)) {
              newData.valor_investido = (q * p).toFixed(2);
           }
        }
        return newData;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    try {
      const token = await user?.getIdToken();
      await api.post('/hodler/launch', {
        ...formData,
        quantidade: parseFloat(formData.quantidade),
        preco_entrada: parseFloat(formData.preco_entrada),
        valor_investido: parseFloat(formData.valor_investido),
      });
      
      setSuccess(true);
      setFormData({
        ativo: '',
        quantidade: '',
        preco_entrada: '',
        valor_investido: '',
        tipo: 'BUY',
        data: new Date().toISOString().split('T')[0],
        notas: ''
      });
    } catch (error) {
      console.error("Erro ao salvar:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <div className="flex items-center gap-4 mb-10">
        <div className="p-3 bg-blue-500/10 rounded-2xl border border-blue-500/20">
          <PlusSquare className="w-8 h-8 text-blue-400" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-white italic tracking-tighter uppercase leading-none">Lançar Posição Hold</h1>
          <p className="text-gray-500 font-medium mt-1">Registre novos aportes para seu portfólio de longo prazo.</p>
        </div>
      </div>

      <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-10 opacity-5 group-hover:opacity-10 transition-opacity">
           <Coins className="w-64 h-64 text-blue-400" />
        </div>

        <form onSubmit={handleSubmit} className="relative space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Ativo */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <Search className="w-3 h-3" /> Ativo (Ticker)
              </label>
              <input 
                name="ativo"
                value={formData.ativo}
                onChange={handleChange}
                placeholder="Ex: BTC, ETH, AAPL"
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:border-blue-500 outline-none transition-all placeholder:text-gray-800"
                required
              />
            </div>

            {/* Tipo de Transação */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <PlusSquare className="w-3 h-3" /> Tipo de Operação
              </label>
              <div className="grid grid-cols-2 gap-4 p-1 bg-white/5 rounded-2xl border border-white/10 h-[58px]">
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, tipo: 'BUY' }))}
                  className={`rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${formData.tipo === 'BUY' ? 'bg-emerald-500 text-dark shadow-lg shadow-emerald-500/20' : 'text-gray-500 hover:text-white'}`}
                >
                  Compra (BUY)
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, tipo: 'SELL' }))}
                  className={`rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${formData.tipo === 'SELL' ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20' : 'text-gray-500 hover:text-white'}`}
                >
                  Venda (SELL)
                </button>
              </div>
            </div>

            {/* Data */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <Calendar className="w-3 h-3" /> Data do Aporte
              </label>
              <input 
                type="date"
                name="data"
                value={formData.data}
                onChange={handleChange}
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:border-blue-500 outline-none transition-all [color-scheme:dark]"
                required
              />
            </div>

            {/* Quantidade */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <PlusSquare className="w-3 h-3" /> Quantidade
              </label>
              <input 
                type="number"
                step="any"
                name="quantidade"
                value={formData.quantidade}
                onChange={handleChange}
                placeholder="Ex: 0.5"
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:border-blue-500 outline-none transition-all placeholder:text-gray-800"
                required
              />
            </div>

            {/* Preço de Entrada */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <DollarSign className="w-3 h-3" /> Preço de Entrada
              </label>
              <input 
                type="number"
                step="any"
                name="preco_entrada"
                value={formData.preco_entrada}
                onChange={handleChange}
                placeholder="Ex: 45000.00"
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:border-blue-500 outline-none transition-all placeholder:text-gray-800"
                required
              />
            </div>

            {/* Valor Investido */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-[10px] font-bold text-blue-400 uppercase tracking-widest flex items-center gap-2">
                <DollarSign className="w-3 h-3" /> Valor Total Investido (USD)
              </label>
              <input 
                type="number"
                step="any"
                name="valor_investido"
                value={formData.valor_investido}
                onChange={handleChange}
                className="w-full bg-blue-500/5 border border-blue-500/20 rounded-2xl p-4 text-white font-black text-xl focus:border-blue-500 outline-none transition-all"
                required
              />
            </div>

            {/* Notas */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <FileText className="w-3 h-3" /> Tese de Investimento / Notas
              </label>
              <textarea 
                name="notas"
                value={formData.notas}
                onChange={handleChange}
                rows={4}
                placeholder="Explique por que comprou hoje..."
                className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:border-blue-500 outline-none transition-all placeholder:text-gray-800 resize-none"
              />
            </div>
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black uppercase italic tracking-widest p-5 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-lg shadow-blue-600/10 disabled:opacity-50"
          >
            {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Sincronizando Hold...
                </>
            ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Efetivar Lançamento
                </>
            )}
          </button>

          {success && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400 text-center font-bold text-sm animate-in zoom-in duration-300">
               ✅ Hold lançado com sucesso no Portfólio!
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default HodlerLaunch;
