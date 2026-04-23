import React from 'react';

import type { Trade } from '../../types/trade';

interface TableProps {
  trades: Trade[];
}

const TradesTable: React.FC<TableProps> = ({ trades }) => {
  return (
    <div className="glass-card p-6 rounded-2xl overflow-hidden shadow-2xl border border-white/5 bg-[#0e1117]">
      <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wide italic flex items-center gap-2">
        <span className="w-2 h-6 bg-emerald-500 rounded-full"></span>
        Últimas Operações
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-gray-800 text-[10px] uppercase tracking-widest text-gray-500 font-black">
              <th className="pb-4 px-2">Ativo</th>
              <th className="pb-4 px-2">Sessão</th>
              <th className="pb-4 px-2">Direção</th>
              <th className="pb-4 px-2">MFE (R)</th>
              <th className="pb-4 px-2">MAE (R)</th>
              <th className="pb-4 px-2">Resultado</th>
              <th className="pb-4 px-2 text-right">Data</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {trades.length > 0 ? (
              trades.map((trade) => (
                <tr key={trade.id} className="group hover:bg-white/5 transition-colors">
                  <td className="py-4 px-2 font-bold text-white uppercase">{trade.ativo}</td>
                  <td className="py-4 px-2">
                    <span className="text-[10px] font-bold text-blue-400 bg-blue-500/10 px-2 py-1 rounded">
                      {trade.session || '---'}
                    </span>
                  </td>
                  <td className="py-4 px-2">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${trade.direcao === 'BUY' || trade.direcao === 'LONG' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                      {trade.direcao}
                    </span>
                  </td>
                  <td className="py-4 px-2 text-emerald-400/60 font-medium text-sm">
                    {trade.mfe !== undefined ? `+${trade.mfe.toFixed(2)}` : '---'}
                  </td>
                  <td className="py-4 px-2 text-rose-400/60 font-medium text-sm">
                    {trade.mae !== undefined ? `-${trade.mae.toFixed(2)}` : '---'}
                  </td>
                  <td className="py-4 px-2">
                    <span className={`font-black text-lg ${trade.pnl && trade.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {trade.pnl !== undefined ? (trade.pnl >= 0 ? '+' : '') : ''}{trade.pnl?.toFixed(2)}R
                    </span>
                  </td>
                  <td className="py-4 px-2 text-right text-gray-400 text-sm">
                    {new Date(trade.data).toLocaleDateString('pt-BR')}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="py-10 text-center text-gray-500 font-medium italic">
                  Nenhum trade encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TradesTable;
