import React, { useState } from 'react';
import type { Trade } from '../../types/trade';
import { ExternalLink, ChevronDown, ChevronUp, AlertCircle, ShieldAlert, Lightbulb, Target, ArrowRightLeft, Clock, Bot } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface TradeGalleryProps {
  trades: Trade[];
  useR: boolean;
}

const TradeGallery: React.FC<TradeGalleryProps> = ({ trades, useR }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!trades || trades.length === 0) return null;

  return (
    <div className="space-y-3">
      {trades.map((trade) => {
        const isExpanded = expandedId === trade.id;
        const ativo = (trade.ativo || 'Desconhecido').replace('_USDC_PERP', '');
        const dataStr = trade.data ? new Date(trade.data).toLocaleDateString('pt-BR') : 'N/A';
        
        const raw_r = trade.resultado_r || trade.pnl || 0;
        const raw_usd = trade.resultado_financeiro || trade.resultado_usd_calc || 0;
        const pnlValue = useR ? raw_r : raw_usd;
        const prefix = useR ? '' : '$';
        const suffix = useR ? 'R' : '';

        const colorClass = pnlValue > 0 ? "text-emerald-400" : 
                           (pnlValue < 0 ? "text-rose-500" : "text-slate-400");

        return (
          <div 
            key={trade.id} 
            className="bg-[#0e1117] border border-slate-800 rounded-xl overflow-hidden transition-all hover:border-slate-700"
          >
            {/* Header / Closed State */}
            <button
              onClick={() => setExpandedId(isExpanded ? null : trade.id)}
              className="w-full px-6 py-4 flex items-center justify-between group"
            >
              <div className="flex items-center gap-6">
                <div className="flex flex-col items-start">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none mb-1">Ativo</span>
                  <span className="text-sm font-black text-white tracking-wider">{ativo}</span>
                </div>
                <div className="h-8 w-px bg-slate-800 hidden md:block" />
                <div className="flex flex-col items-start hidden md:flex">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none mb-1">Data</span>
                  <span className="text-xs font-mono text-slate-300">{dataStr}</span>
                </div>
              </div>

              <div className="flex items-center gap-8">
                <div className="flex flex-col items-end">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none mb-1">Resultado</span>
                  <span className={`text-lg font-mono font-black ${colorClass}`}>
                    {pnlValue > 0 ? '+' : ''}{prefix}{Number(pnlValue).toFixed(2)}{suffix}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-white/5 text-slate-500 group-hover:text-[#60B4FF] transition-colors">
                  {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </div>
            </button>

            {/* Expanded Content */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                >
                  <div className="px-6 pb-6 pt-2 border-t border-slate-800/50">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-4">
                      {/* Left Side: Image and Metrics */}
                      <div className="space-y-6">
                        {trade.imagem_url && trade.imagem_url.trim() !== '' && trade.imagem_url !== 'nan' ? (
                          <div className="relative group">
                            <img 
                              src={trade.imagem_url} 
                              alt={`Setup ${ativo}`} 
                              className="w-full rounded-xl border border-slate-800 shadow-2xl object-cover max-h-[300px]"
                            />
                            <a 
                              href={trade.imagem_url} 
                              target="_blank" 
                              rel="noreferrer"
                              className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl"
                            >
                              <div className="bg-[#60B4FF] text-dark px-4 py-2 rounded-lg font-black text-[10px] uppercase flex items-center gap-2">
                                <ExternalLink size={14} /> Abrir em Nova Aba
                              </div>
                            </a>
                          </div>
                        ) : (
                          <div className="w-full aspect-video bg-slate-900/50 rounded-xl border border-dashed border-slate-800 flex items-center justify-center text-slate-600 italic text-[10px] uppercase tracking-widest">
                            Sem imagem disponível
                          </div>
                        )}

                        <div className="grid grid-cols-3 gap-4">
                          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800/50">
                            <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1 mb-1">
                              <ArrowRightLeft size={10} /> Direção
                            </span>
                            <span className="text-xs font-bold text-white uppercase">{trade.tipo || trade.direcao || 'N/A'}</span>
                          </div>
                          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800/50">
                            <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1 mb-1">
                              <Clock size={10} /> Sessão
                            </span>
                            <span className="text-xs font-bold text-white uppercase">{trade.session || trade.sessao || 'N/A'}</span>
                          </div>
                          <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-800/50">
                            <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1 mb-1">
                              <Target size={10} /> Setup
                            </span>
                            <span className="text-xs font-bold text-white uppercase">{trade.setup || 'N/A'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right Side: Analysis Blocks (Neutral Colors) */}
                      <div className="space-y-4">
                        <div className="bg-slate-900/50 p-4 rounded-xl border border-white/5">
                          <h5 className="text-[10px] text-gray-500 font-black uppercase mb-2 flex items-center gap-2">
                            <Target className="w-3 h-3" /> Motivo da Entrada / Stop
                          </h5>
                          <p className="text-xs text-white leading-relaxed">{trade.motivo_stop || 'Nenhum comentário registrado'}</p>
                        </div>

                        <div className="bg-slate-900/50 p-4 rounded-xl border border-white/5">
                          <h5 className="text-[10px] text-gray-500 font-black uppercase mb-2 flex items-center gap-2">
                            <AlertCircle className="w-3 h-3" /> Erro Operacional
                          </h5>
                          <p className="text-xs text-white leading-relaxed">{trade.erro_comum || 'Execução impecável'}</p>
                        </div>

                        <div className="bg-slate-900/50 p-4 rounded-xl border border-white/5">
                          <h5 className="text-[10px] text-gray-500 font-black uppercase mb-2 flex items-center gap-2">
                            <Lightbulb className="w-3 h-3" /> Lição Aprendida
                          </h5>
                          <p className="text-xs text-white italic leading-relaxed">"{trade.licao_do_dia || 'Sem lição registrada'}"</p>
                        </div>

                        <div className="bg-slate-900/50 p-4 rounded-xl border border-white/5">
                          <h5 className="text-[10px] text-gray-500 font-black uppercase mb-2 flex items-center gap-2">
                            <ShieldAlert className="w-3 h-3" /> Plano de Ação
                          </h5>
                          <p className="text-xs text-white leading-relaxed">{trade.acao || 'Tudo conforme o plano'}</p>
                        </div>

                        {trade.mentor_suggestion && (
                          <div className="bg-emerald-900/20 p-4 rounded-xl border border-emerald-500/20">
                            <h5 className="text-[10px] text-emerald-500 font-black uppercase mb-2 flex items-center gap-2">
                              <Bot className="w-3 h-3" /> Sugestão do Mentor
                            </h5>
                            <p className="text-xs text-slate-200 leading-relaxed italic">"{trade.mentor_suggestion}"</p>
                          </div>
                        )}

                        <button className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#60B4FF]/10 hover:bg-[#60B4FF]/20 rounded-xl border border-[#60B4FF]/20 text-[10px] font-black uppercase tracking-widest text-[#60B4FF] transition-all group">
                          <Bot className="w-4 h-4 group-hover:scale-110 transition-transform" /> Análise do Mentor IA
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export default TradeGallery;
