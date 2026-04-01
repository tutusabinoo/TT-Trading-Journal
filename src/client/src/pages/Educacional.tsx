import { useState } from 'react';
import { 
  BookOpen, 
  ClipboardCheck, 
  Calendar as CalendarIcon, 
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Target,
  ShieldCheck,
  Library
} from 'lucide-react';

const Educacional = () => {
  const [activeTab, setActiveTab] = useState<'checklist' | 'calendar' | 'library'>('checklist');

  const checklists = [
    {
      title: "Modelagem de Entrada (ICT Concepts)",
      items: [
        "Identificação de Liquidez (BSL/SSL)",
        "Deslocamento Institucional (MSS)",
        "Formação de FVG (Fair Value Gap)",
        "Retorno ao POI (Premium/Discount)",
        "Gatilho em LTF (Entry Scenario)"
      ]
    },
    {
      title: "Psicologia & Disciplina",
      items: [
        "Respirar fundo antes da execução",
        "Aceitar o risco do trade (R$)",
        "Definir RR mínimo de 3:1",
        "Proibido Overtrading (Máx. 2 stops/dia)",
        "Análise Neutra (Sem viés emocional)"
      ]
    }
  ];

  const resources = [
    { title: "Inner Circle Trader", url: "https://www.youtube.com/@InnerCircleTrader", description: "O criador da metodologia SMC/ICT." },
    { title: "Forex Factory", url: "https://www.forexfactory.com/calendar", description: "Calendário econômico oficial." },
    { title: "Investing.com", url: "https://br.investing.com/economic-calendar/", description: "Notícias e dados macro em tempo real." }
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 animate-in fade-in duration-500">
      <div className="flex items-center gap-4 mb-12">
        <div className="p-3 bg-emerald-500/10 rounded-2xl">
          <BookOpen className="w-8 h-8 text-emerald-400" />
        </div>
        <div>
          <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase leading-none">Academia de Performance</h1>
          <p className="text-gray-500 font-medium mt-1">Checklists táticos, calendário macro e recursos educacionais.</p>
        </div>
      </div>

      {/* Internal Navigation Tabs */}
      <div className="flex gap-4 mb-10 overflow-x-auto pb-2 scrollbar-hide">
        {[
          { id: 'checklist', label: 'Checklists', icon: ClipboardCheck },
          { id: 'calendar', label: 'Calendário Macro', icon: CalendarIcon },
          { id: 'library', label: 'Biblioteca', icon: Library }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-3 px-6 py-4 rounded-2xl font-bold transition-all whitespace-nowrap border ${
              activeTab === tab.id 
                ? 'bg-gradient-premium text-dark border-transparent shadow-lg shadow-emerald-500/10' 
                : 'bg-white/5 text-gray-500 border-white/5 hover:bg-white/10'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-12">
        {activeTab === 'checklist' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in slide-in-from-bottom duration-500">
            {checklists.map((section, idx) => (
              <div key={idx} className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                  <ShieldCheck className="w-32 h-32 text-emerald-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-wider flex items-center gap-2 italic">
                  <Target className="w-5 h-5 text-emerald-400" /> {section.title}
                </h3>
                <div className="space-y-4">
                  {section.items.map((item, i) => (
                    <div key={i} className="flex items-start gap-4 p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-emerald-500/20 transition-all group">
                       <div className="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-bold text-xs shrink-0">
                          {i + 1}
                       </div>
                       <span className="text-sm font-medium text-gray-400 group-hover:text-white transition-colors">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'calendar' && (
          <div className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 animate-in slide-in-from-bottom duration-500">
            <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-wider flex items-center gap-2 italic">
              <CalendarIcon className="w-5 h-5 text-emerald-400" /> Agenda Macroeconômica
            </h3>
            <div className="aspect-video w-full bg-white/5 rounded-3xl border border-dashed border-white/10 flex flex-col items-center justify-center text-center p-12">
               <CalendarIcon className="w-16 h-16 text-gray-700 mb-6" />
               <p className="text-gray-500 font-medium mb-6 max-w-sm">
                 O Calendário Econômico oficial está sendo integrado ao terminal via Widget TradingView. 
                 Consulte as notícias semanais para evitar volatilidade de 'High Impact'.
               </p>
               <a 
                 href="https://www.forexfactory.com/calendar" 
                 target="_blank" 
                 rel="noopener noreferrer"
                 className="flex items-center gap-2 px-6 py-3 bg-emerald-500/10 text-emerald-400 font-bold rounded-2xl border border-emerald-500/20 hover:bg-emerald-500/20 transition-all"
               >
                 Acessar Forex Factory <ExternalLink className="w-4 h-4" />
               </a>
            </div>
          </div>
        )}

        {activeTab === 'library' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-bottom duration-500">
            {resources.map((link, idx) => (
              <a 
                key={idx}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#0e1117] border border-white/5 rounded-3xl p-8 hover:border-emerald-500/30 transition-all group relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-all transform translate-x-4 group-hover:translate-x-0">
                   <ChevronRight className="w-8 h-8 text-emerald-400" />
                </div>
                <div className="p-3 bg-white/5 rounded-2xl w-fit mb-6 group-hover:bg-emerald-500/10 transition-all">
                   <TrendingUp className="w-6 h-6 text-emerald-400" />
                </div>
                <h4 className="text-lg font-bold text-white mb-2 uppercase tracking-tighter italic">{link.title}</h4>
                <p className="text-xs text-gray-500 leading-relaxed font-medium">{link.description}</p>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Educacional;
