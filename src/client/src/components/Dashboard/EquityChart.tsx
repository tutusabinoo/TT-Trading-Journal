import React from 'react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

interface ChartProps {
  data: { data: string; acumulado: number }[];
}

const EquityChart: React.FC<ChartProps> = ({ data }) => {
  return (
    <div className="glass-card p-6 rounded-2xl mb-8">
      <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2 uppercase tracking-wide">
        Curva de Equity (R)
      </h3>
      <div className="h-[350px] w-full flex items-center justify-center">
        {data && data.length > 1 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
            <defs>
              <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
            <XAxis 
              dataKey="data" 
              stroke="#9ca3af" 
              fontSize={12} 
              tickLine={false} 
              axisLine={false}
              tickFormatter={(val) => {
                const date = new Date(val);
                return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
              }}
            />
            <YAxis 
              stroke="#9ca3af" 
              fontSize={12} 
              tickLine={false} 
              axisLine={false}
              tickFormatter={(val) => `${val}R`}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#1f2937', 
                border: 'none', 
                borderRadius: '12px',
                color: '#fff' 
              }}
              labelStyle={{ color: '#9ca3af' }}
              labelFormatter={(val) => new Date(val).toLocaleDateString('pt-BR')}
            />
            <Area 
              type="monotone" 
              dataKey="acumulado" 
              stroke="#10b981" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorEquity)" 
            />
          </AreaChart>
        </ResponsiveContainer>
        ) : (
          <div className="flex flex-col items-center gap-2 text-gray-500">
             <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center">📉</div>
             <p className="text-xs font-bold uppercase tracking-widest">Dados insuficientes para gerar curva</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default EquityChart;
