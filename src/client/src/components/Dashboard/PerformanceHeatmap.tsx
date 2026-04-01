import React from 'react';
import CalendarHeatmap from 'react-calendar-heatmap';
import 'react-calendar-heatmap/dist/styles.css';

interface HeatmapData {
  date: string;
  count: number;
  pnl: number;
}

interface PerformanceHeatmapProps {
  data: HeatmapData[];
}

const PerformanceHeatmap: React.FC<PerformanceHeatmapProps> = ({ data }) => {
  const today = new Date();
  const lastYear = new Date(new Date().setFullYear(today.getFullYear() - 1));

  return (
    <div className="bg-white/5 border border-white/5 rounded-3xl p-6 shadow-xl backdrop-blur-sm">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-white font-bold text-lg">Calendário de Performance</h3>
          <p className="text-gray-500 text-xs mt-1">Sua consistência nos últimos 365 dias</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-red-500/20 shadow-[0_0_8px_rgba(239,68,68,0.2)]"></div>
            <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Perda</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-gray-800"></div>
            <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Neutro</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]"></div>
            <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Lucro</span>
          </div>
        </div>
      </div>

      <div className="heatmap-container overflow-x-auto pb-2">
        <CalendarHeatmap
          startDate={lastYear}
          endDate={today}
          values={data as any}
          classForValue={(value: any) => {
            if (!value || value.pnl === 0) {
              return 'color-empty';
            }
            if (value.pnl > 0) {
              if (value.pnl > 3) return 'color-github-4';
              if (value.pnl > 1) return 'color-github-3';
              return 'color-github-2';
            } else {
              if (value.pnl < -3) return 'color-github-loss-4';
              return 'color-github-loss-2';
            }
          }}
          tooltipDataAttrs={(value: any) => {
            const attr: any = {};
            if (value && value.date) {
              attr['data-tip'] = `${value.date}: ${value.pnl.toFixed(2)} R`;
              attr['title'] = `${value.date}: ${value.pnl.toFixed(2)} R`;
            } else {
              attr['title'] = 'Sem operações';
            }
            return attr;
          }}
          showWeekdayLabels={true}
          weekdayLabels={['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']}
        />



      </div>


      <style>{`
        .react-calendar-heatmap .color-empty { fill: #1a1d23; transition: fill 0.3s ease; }
        .react-calendar-heatmap .color-github-2 { fill: #10b981; fill-opacity: 0.3; }
        .react-calendar-heatmap .color-github-3 { fill: #10b981; fill-opacity: 0.6; }
        .react-calendar-heatmap .color-github-4 { fill: #10b981; fill-opacity: 1; filter: drop-shadow(0 0 5px rgba(16,185,129,0.4)); }
        
        .react-calendar-heatmap .color-github-loss-2 { fill: #ef4444; fill-opacity: 0.3; }
        .react-calendar-heatmap .color-github-loss-4 { fill: #ef4444; fill-opacity: 0.8; filter: drop-shadow(0 0 5px rgba(239,68,68,0.4)); }
        
        .react-calendar-heatmap rect { rx: 2px; ry: 2px; transition: transform 0.2s ease, opacity 0.2s ease; cursor: pointer; }
        .react-calendar-heatmap rect:hover { transform: scale(1.2); transform-origin: center; opacity: 0.8; }
        
        .react-calendar-heatmap text { font-size: 8px; fill: #4b5563; font-weight: bold; }
      `}</style>
    </div>
  );
};

export default PerformanceHeatmap;
