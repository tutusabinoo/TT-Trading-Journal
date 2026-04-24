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
    <div className="h-[350px] w-full flex items-center justify-center">
      {data && data.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#60B4FF" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#60B4FF" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
            <XAxis 
              dataKey="data" 
              stroke="#718096" 
              fontSize={10} 
              tickLine={false} 
              axisLine={false}
              tickFormatter={(val) => {
                const date = new Date(val);
                return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
              }}
            />
            <YAxis 
              stroke="#718096" 
              fontSize={10} 
              tickLine={false} 
              axisLine={false}
              tickFormatter={(val) => `${val}R`}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#1a1e23', 
                border: '1px solid rgba(255,255,255,0.1)', 
                borderRadius: '12px',
                color: '#fff' 
              }}
              labelStyle={{ color: '#9ca3af' }}
              labelFormatter={(val) => new Date(val).toLocaleDateString('pt-BR')}
            />
            <Area 
              type="monotone" 
              dataKey="acumulado" 
              stroke="#60B4FF" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorEquity)" 
              animationDuration={1500}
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
  );
};

export default EquityChart;
