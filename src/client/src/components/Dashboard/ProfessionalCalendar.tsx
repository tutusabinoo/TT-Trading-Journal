import React from 'react';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';

interface ProfessionalCalendarProps {
  dailyPnl: Record<string, number>;
  onDateClick: (date: string | null) => void;
  selectedDate: string | null;
}

const ProfessionalCalendar: React.FC<ProfessionalCalendarProps> = ({ dailyPnl, onDateClick, selectedDate }) => {
  const [currentMonth, setCurrentMonth] = React.useState(new Date());

  // Get days in month
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const daysInMonth = getDaysInMonth(currentMonth.getFullYear(), currentMonth.getMonth());
  const firstDay = getFirstDayOfMonth(currentMonth.getFullYear(), currentMonth.getMonth());

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const padding = Array.from({ length: firstDay === 0 ? 6 : firstDay - 1 }, (_, i) => null); // Adjust for Monday start

  // Removido React.useMemo pnlMap pois agora recebemos o objeto pronto do backend

  const monthName = currentMonth.toLocaleString('pt-BR', { month: 'long' });
  const year = currentMonth.getFullYear();

  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));

  return (
    <div className="bg-[#161b22] border border-slate-800 rounded-3xl p-8 shadow-2xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-6 w-1 bg-[#60B4FF] rounded-full" />
            <h3 className="text-xl font-black text-white uppercase tracking-widest italic">Calendário de Performance</h3>
          </div>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-2 ml-4">
            Análise Diária em R-Multiple
          </p>
        </div>
        <div className="flex items-center gap-4 bg-[#0e1117] p-1.5 rounded-xl border border-slate-800">
          <button onClick={prevMonth} className="p-2 hover:bg-white/5 rounded-lg text-slate-400 transition-colors">
            <ChevronLeft size={18} />
          </button>
          <span className="text-xs font-black text-white uppercase italic min-w-[120px] text-center tracking-widest">
            {monthName} {year}
          </span>
          <button onClick={nextMonth} className="p-2 hover:bg-white/5 rounded-lg text-slate-400 transition-colors">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-slate-800 rounded-2xl overflow-hidden border border-slate-800">
        {['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB', 'DOM'].map(day => (
          <div key={day} className="bg-[#0e1117] p-4 text-center text-[10px] font-black text-slate-500 tracking-widest">
            {day}
          </div>
        ))}
        
        {[...padding, ...days].map((day, idx) => {
          if (day === null) return <div key={`pad-${idx}`} className="bg-[#0e1117]/50 h-24" />;

          const dateStr = `${year}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const pnl = dailyPnl[dateStr];
          const isSelected = selectedDate === dateStr;
          
          let bgColor = 'bg-[#0e1117]';
          let textColor = 'text-slate-600';
          let opacity = '';

          if (pnl > 0) {
            bgColor = 'bg-[#60B4FF]';
            textColor = 'text-white font-black';
            const intensity = Math.min(Math.ceil(pnl * 2), 9);
            opacity = `opacity-${Math.max(intensity * 10, 20)}`;
          } else if (pnl < 0) {
            bgColor = 'bg-rose-500/10';
            textColor = 'text-rose-400';
            opacity = 'opacity-100';
          }

          return (
            <button
              key={day}
              onClick={() => onDateClick(isSelected ? null : dateStr)}
              className={`h-24 relative p-3 transition-all group ${isSelected ? 'ring-2 ring-inset ring-[#60B4FF] z-10 bg-slate-900' : 'bg-[#0e1117] hover:bg-white/[0.02]'}`}
            >
              <div className={`absolute inset-0 ${bgColor} ${opacity} transition-opacity`} />
              
              <div className="relative flex flex-col h-full justify-between items-center text-center">
                <span className={`text-[10px] font-mono font-black self-start z-10 ${isSelected ? 'text-[#60B4FF]' : 'text-slate-600'}`}>{day}</span>

                {typeof pnl === 'number' ? (
                  <div className="flex-1 flex items-center justify-center z-10">
                    <span className={`text-xs font-mono font-black italic tracking-tighter text-white drop-shadow-lg`}>
                      {pnl > 0 ? '+' : ''}{pnl.toFixed(1)}R
                    </span>
                  </div>
                ) : (
                  <div className="flex-1" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center gap-6">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-[#60B4FF] opacity-20 border border-[#60B4FF]/30" />
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Performance Positiva</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm bg-rose-500/10 border border-rose-500/30" />
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Drawdown</span>
        </div>
        <div className="ml-auto flex items-center gap-2 text-[#60B4FF]/60">
           <Info size={12} />
           <span className="text-[9px] font-black uppercase tracking-widest italic">Filtro Ativo: Selecione um dia para isolar dados</span>
        </div>
      </div>
    </div>
  );
};

export default ProfessionalCalendar;
