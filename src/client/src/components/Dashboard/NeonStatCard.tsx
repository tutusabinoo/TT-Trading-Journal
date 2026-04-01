import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface NeonStatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  subValue?: string;
  type?: 'positive' | 'negative' | 'neutral';
}

const NeonStatCard: React.FC<NeonStatCardProps> = ({ 
  label, 
  value, 
  icon: Icon, 
  subValue, 
  type = 'neutral' 
}) => {
  const getColors = () => {
    switch (type) {
      case 'positive':
        return {
          text: 'text-[#39ff14]',
          bg: 'bg-[#39ff14]/10',
          border: 'border-[#39ff14]/20',
          shadow: 'shadow-[#39ff14]/5',
          glow: 'after:bg-[#39ff14]/30'
        };
      case 'negative':
        return {
          text: 'text-[#ff4040]',
          bg: 'bg-[#ff4040]/10',
          border: 'border-[#ff4040]/20',
          shadow: 'shadow-[#ff4040]/5',
          glow: 'after:bg-[#ff4040]/30'
        };
      default:
        return {
          text: 'text-emerald-400',
          bg: 'bg-emerald-400/10',
          border: 'border-emerald-400/20',
          shadow: 'shadow-emerald-400/5',
          glow: 'after:bg-emerald-400/30'
        };
    }
  };

  const colors = getColors();

  return (
    <div className={`relative overflow-hidden bg-[#0e1117] border ${colors.border} rounded-2xl p-6 transition-all duration-300 hover:scale-[1.02] ${colors.shadow} shadow-lg after:content-[''] after:absolute after:top-0 after:left-0 after:w-full after:h-[2px] after:opacity-50 ${colors.glow}`}>
      <div className="flex justify-between items-start mb-4">
        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{label}</span>
        <div className={`p-2 rounded-lg ${colors.bg}`}>
          <Icon className={`w-4 h-4 ${colors.text}`} />
        </div>
      </div>
      
      <div className="flex flex-col">
        <span className={`text-3xl font-black italic tracking-tighter ${colors.text}`}>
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

export default NeonStatCard;
