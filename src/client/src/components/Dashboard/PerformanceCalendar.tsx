import React from 'react';
import CalendarHeatmap from 'react-calendar-heatmap';
import 'react-calendar-heatmap/dist/styles.css';

interface PerformanceCalendarProps {
  data: { date: string; pnl: number }[];
}

const PerformanceCalendar: React.FC<PerformanceCalendarProps> = ({ data }) => {
  const today = new Date();
  const startDate = new Date();
  startDate.setMonth(today.getMonth() - 5); // 6 months total

  return (
    <div className="performance-calendar-container bg-[#0e1117] border border-white/5 rounded-3xl p-8 shadow-xl">
      <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wider flex items-center gap-2 italic">
        <span className="w-2 h-6 bg-[#60B4FF] rounded-full mr-2"></span>
        Mapa de Performance (RR)
      </h3>
      
      <div className="heatmap-wrapper">
        <CalendarHeatmap
          startDate={startDate}
          endDate={today}
          values={data}
          classForValue={(value) => {
            if (!value || value.pnl === 0) return 'color-empty';
            const val = Math.abs(value.pnl);
            if (val <= 1) return 'color-level-1';
            if (val <= 2) return 'color-level-2';
            if (val <= 4) return 'color-level-3';
            return 'color-level-4';
          }}
          tooltipDataAttrs={(value: any) => {
            if (!value || !value.date) return { 'data-tip': 'Sem dados' };
            const pnlValue = value.pnl || 0;
            return {
              'data-tip': `${value.date}: ${pnlValue.toFixed(2)}R`,
            };
          }}
          showWeekdayLabels={true}
        />
      </div>

      <div className="flex items-center justify-end gap-3 mt-6">
        <span className="text-[8px] text-gray-600 font-bold uppercase tracking-widest mr-2">Intensidade (R)</span>
        <div className="flex gap-1">
          <div className="w-3 h-3 bg-[#1e293b] rounded-sm" title="Neutro"></div>
          <div className="w-3 h-3 bg-[#60B4FF]/20 rounded-sm" title="0-1R"></div>
          <div className="w-3 h-3 bg-[#60B4FF]/40 rounded-sm" title="1-2R"></div>
          <div className="w-3 h-3 bg-[#60B4FF]/70 rounded-sm" title="2-4R"></div>
          <div className="w-3 h-3 bg-[#60B4FF] rounded-sm" title=">4R"></div>
        </div>
      </div>

      <style>{`
        .react-calendar-heatmap .color-empty { fill: #1e293b; }
        .react-calendar-heatmap .color-level-1 { fill: rgba(96, 180, 255, 0.2); }
        .react-calendar-heatmap .color-level-2 { fill: rgba(96, 180, 255, 0.4); }
        .react-calendar-heatmap .color-level-3 { fill: rgba(96, 180, 255, 0.7); }
        .react-calendar-heatmap .color-level-4 { fill: rgba(96, 180, 255, 1); }
        
        .react-calendar-heatmap rect {
          rx: 2px;
          ry: 2px;
          transition: all 0.2s;
        }
        
        .react-calendar-heatmap rect:hover {
          stroke: #fff;
          stroke-width: 1px;
          opacity: 0.8;
        }

        .heatmap-wrapper {
          padding: 10px 0;
        }

        .react-calendar-heatmap text {
          font-size: 8px;
          fill: #4a5568;
          font-weight: bold;
        }
      `}</style>
    </div>
  );
};

export default PerformanceCalendar;
