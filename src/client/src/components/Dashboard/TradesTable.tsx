import React from 'react';

interface Trade {
  id: string;
  ativo: string;
  direcao: string;
  resultado_r: number;
  data: string;
}

interface TableProps {
  trades: Trade[];
}

const TradesTable: React.FC<TableProps> = ({ trades }) => {
  return (
    <div className="glass-card p-6 rounded-2xl overflow-hidden">
      <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wide">
        Últimas Operações
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="pb-4 text-emerald-400 font-medium">Ativo</th>
              <th className="pb-4 text-emerald-400 font-medium">Direção</th>
              <th className="pb-4 text-emerald-400 font-medium">Resultado</th>
              <th className="pb-4 text-emerald-400 font-medium text-right">Data</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {trades.length > 0 ? (
              trades.map((trade) => (
                <tr key={trade.id} className="group hover:bg-white/5 transition-colors">
                  <td className="py-4 font-bold text-white uppercase">{trade.ativo}</td>
                  <td className="py-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${trade.direcao === 'BUY' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                      {trade.direcao}
                    </span>
                  </td>
                  <td className="py-4">
                    <span className={`font-bold ${trade.resultado_r >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {trade.resultado_r >= 0 ? '+' : ''}{trade.resultado_r.toFixed(2)}R
                    </span>
                  </td>
                  <td className="py-4 text-right text-gray-400">
                    {new Date(trade.data).toLocaleDateString('pt-BR')}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="py-10 text-center text-gray-500 font-medium">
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
