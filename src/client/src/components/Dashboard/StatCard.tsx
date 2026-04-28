import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  subValue?: string;
  type?: 'positive' | 'negative' | 'neutral';
  tooltip?: string;
}

const StatCard: React.FC<StatCardProps> = ({ 
  label, 
  value, 
  icon: Icon, 
  subValue, 
  type = 'neutral',
  tooltip
}) => {
  const getColors = () => {
    switch (type) {
      case 'positive':
        return {
          text: 'text-white',
          bg: 'bg-white/5',
          border: 'border-white/10',
          icon: 'text-[#60B4FF]',
        };
      case 'negative':
        return {
          text: 'text-white',
          bg: 'bg-white/5',
          border: 'border-white/10',
          icon: 'text-gray-400',
        };
      default:
        return {
          text: 'text-white',
          bg: 'bg-white/5',
          border: 'border-white/10',
          icon: 'text-[#60B4FF]',
        };
    }
  };

  const colors = getColors();

  return (
    <div 
      className={`group relative overflow-hidden bg-[#0e1117] border ${colors.border} rounded-2xl p-6 transition-all duration-300 hover:border-[#60B4FF]/30 shadow-sm`}
      title={tooltip}
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{label}</span>
        </div>
        <div className={`p-2 rounded-lg ${colors.bg}`}>
          <Icon className={`w-4 h-4 ${colors.icon}`} />
        </div>
      </div>
      
      <div className="flex flex-col">
        <span className={`text-3xl font-black tracking-tighter font-mono-data ${colors.text}`}>
          {value !== undefined && value !== null ? value : "---"}
        </span>
        {subValue && (
          <span className="text-[10px] font-medium text-gray-600 mt-1 uppercase tracking-wider">
            {subValue}
          </span>
        )}
      </div>
    </div>
  );
};

export default StatCard;
