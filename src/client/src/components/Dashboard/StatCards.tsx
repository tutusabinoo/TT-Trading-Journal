import React from 'react';
import { TrendingUp, Target, Activity, ArrowDownCircle } from 'lucide-react';

interface StatsProps {
  summary: {
    win_rate: number;
    profit_factor: number;
    expectancy: number;
    max_drawdown: number;
    total_trades: number;
  };
}

const StatCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  isPositive?: boolean;
}> = ({ title, value, icon, trend, isPositive }) => (
  <div className="glass-card p-6 rounded-2xl flex flex-col gap-2 relative overflow-hidden group">
    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
      {icon}
    </div>
    <span className="text-gray-400 text-sm font-medium uppercase tracking-wider">{title}</span>
    <div className="flex items-end gap-3">
      <span className="text-3xl font-bold text-white leading-none">{value}</span>
      {trend && (
        <span className={`text-xs font-bold px-2 py-1 rounded-lg ${isPositive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
          {trend}
        </span>
      )}
    </div>
  </div>
);

const StatCards: React.FC<StatsProps> = ({ summary }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <StatCard 
        title="Win Rate" 
        value={`${summary.win_rate?.toFixed(1) || 0}%`} 
        icon={<Target className="w-12 h-12" />}
        trend={summary.win_rate > 50 ? '+BOM' : '-ALERTA'}
        isPositive={summary.win_rate >= 50}
      />
      <StatCard 
        title="Profit Factor" 
        value={summary.profit_factor?.toFixed(2) || '0.00'} 
        icon={<TrendingUp className="w-12 h-12" />}
        isPositive={summary.profit_factor >= 1}
      />
      <StatCard 
        title="Expectativa" 
        value={`${summary.expectancy?.toFixed(2) || 0}R`} 
        icon={<Activity className="w-12 h-12" />}
        isPositive={summary.expectancy > 0}
      />
      <StatCard 
        title="Drawdown Máx" 
        value={`${summary.max_drawdown?.toFixed(1) || 0}%`} 
        icon={<ArrowDownCircle className="w-12 h-12" />}
        isPositive={summary.max_drawdown < 10}
      />
    </div>
  );
};

export default StatCards;
