import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  TrendingUp, 
  Target, 
  Activity, 
  ShieldAlert, 
  LineChart, 
  ArrowUpRight, 
  Zap,
  Info,
  Clock,
  PieChart as PieIcon,
  AlertTriangle,
  BrainCircuit,
  Calendar,
  Shield,
  BookOpen,
  Sparkles,
  Wallet,
  Briefcase,
  Scale,
  History
} from 'lucide-react';
import { Navbar } from '../components/landing/Navbar';
import StatCard from '../components/Dashboard/StatCard';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';

const MOCK_DAY_DATA = [
  { dia: 'Seg', resultado: 1.2 },
  { dia: 'Ter', resultado: 2.5 },
  { dia: 'Qua', resultado: -0.8 },
  { dia: 'Qui', resultado: 3.4 },
  { dia: 'Sex', resultado: -0.5 },
];

const MOCK_ASSET_DATA = [
  { name: 'BTC/USD', value: 45 },
  { name: 'ETH/USD', value: 30 },
  { name: 'SOL/USD', value: 15 },
  { name: 'OUTROS', value: 10 },
];

const COLORS = ['#60B4FF', '#3b82f6', '#1e40af', '#1e3a8a'];

const Sobre = () => {
  const hodlerRef = useRef<HTMLDivElement>(null);
  const [showHodler, setShowHodler] = useState(false);

  const scrollToHodler = () => {
    setShowHodler(true);
  };

  // Scroll after state change and re-render
  useEffect(() => {
    if (showHodler && hodlerRef.current) {
      hodlerRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [showHodler]);

  return (
    <div className="min-h-screen bg-[#0e1117] text-gray-300 pb-20">
      <Navbar />
      
      {/* Header Seção */}
      <div className="relative min-h-[500px] py-24 flex items-center justify-center overflow-hidden border-b border-white/5 pt-32">
        <div className="absolute inset-0 bg-gradient-to-b from-[#60B4FF]/10 to-transparent" />
        <div className="relative z-10 text-center space-y-6 px-6">
          <h1 className="text-5xl md:text-7xl font-black text-white italic tracking-tighter uppercase leading-[1.1]">
            Rigor Matemático <br /> 
            <span className="text-[#60B4FF]">Vantagem Estatística</span>
          </h1>
          <p className="max-w-2xl mx-auto text-gray-500 font-bold uppercase tracking-[0.2em] text-xs md:text-sm">
            Entenda a ciência por trás do TT Terminal e como transformamos dados brutos em inteligência operacional.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 md:-mt-20 -mt-10 relative z-20">
        
        {/* 1. Seção: O Motor de Performance */}
        <section className="mb-32">
          <div className="flex items-center gap-4 mb-12">
            <div className="h-10 w-2 bg-[#60B4FF] rounded-full" />
            <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">O Motor de Performance</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div className="space-y-8 text-lg leading-relaxed">
              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <Activity className="w-5 h-5 text-[#60B4FF]" /> Win Rate (Taxa de Acerto)
                </h3>
                <p>
                  No código do TT Terminal, o <span className="text-white font-mono">Win Rate</span> é calculado pela razão entre operações fechadas no lucro e o total de operações. No entanto, o sistema o trata como um <strong>mito perigoso</strong> quando isolado. 
                </p>
                <p className="text-sm border-l-2 border-[#60B4FF]/30 pl-4 italic text-gray-500">
                  O terminal contextualiza essa métrica cruzando-a com o R:R Médio para garantir que sua taxa de acerto sustente matematicamente o seu drawdown.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <TrendingUp className="w-5 h-5 text-[#60B4FF]" /> Profit Factor (Fator de Lucro)
                </h3>
                <p>
                  Esta é a métrica suprema da rentabilidade. A fórmula aplicada é: 
                  <span className="block my-4 p-4 bg-white/5 rounded-xl font-mono text-[#60B4FF] text-center italic">
                    Profit Factor = Σ Lucros / Σ Perdas
                  </span>
                  Um <span className="text-white">Profit Factor</span> acima de <strong>1.5</strong> indica um sistema profissional. Ele revela se o seu lucro é fruto de uma vantagem real ou apenas sorte temporária.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <Target className="w-5 h-5 text-[#60B4FF]" /> Expectativa Matemática (Expectancy)
                </h3>
                <p>
                  Calculado como <span className="text-white font-mono">(Win% * AvgWin) - (Loss% * AvgLoss)</span>. O <span className="text-white font-mono">Expectancy</span> prevê o valor médio que você ganha em cada trade no longo prazo. 
                </p>
              </div>
            </div>

            {/* Benchmark Cards */}
            <div className="space-y-6">
              <div className="p-6 bg-[#161b22] border border-white/5 rounded-3xl shadow-2xl">
                <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                  <Zap className="w-3 h-3 text-gold" /> Benchmark: Trader Consistente
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <StatCard label="Win Rate" value="54.2%" icon={Activity} type="neutral" subValue="Equilibrado" />
                  <StatCard label="Profit Factor" value="1.82" icon={TrendingUp} type="positive" subValue="Alta Performance" />
                  <StatCard label="Avg R:R" value="2.4R" icon={ArrowUpRight} type="positive" subValue="Ganho Médio" />
                  <StatCard label="Expectancy" value="0.65R" icon={Target} type="neutral" subValue="Por Trade" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Seção: Performance por Janela Temporal */}
        <section className="mb-32">
          <div className="flex items-center gap-4 mb-12">
            <div className="h-10 w-2 bg-blue-500 rounded-full" />
            <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">Performance por Janela Temporal</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 text-lg leading-relaxed">
              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <Clock className="w-5 h-5 text-[#60B4FF]" /> Performance por Horário e Dia
                </h3>
                <p>
                  O terminal agrupa cada execução por timestamp, gerando as métricas <span className="text-white font-mono">by_day</span> e <span className="text-white font-mono">by_session</span>.
                </p>
                <ul className="space-y-3 text-sm">
                  <li className="flex gap-2">
                    <span className="text-[#60B4FF] font-bold">●</span>
                    <span><strong>Lógica:</strong> Identifica padrões de rentabilidade em sessões específicas (Ásia, Londres, NY).</span>
                  </li>
                  <li className="flex gap-2 text-gray-500 italic">
                    <span className="text-[#60B4FF] font-bold">●</span>
                    <span><strong>Benefício:</strong> Elimina o 'overtrading' por fadiga mental. Se seus dados mostram prejuízo recorrente após as 12h, o sistema recomenda o encerramento do dia.</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="bg-[#161b22] border border-white/5 rounded-3xl p-6 h-[300px]">
               <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4">Resultado por Dia (Exemplo em R)</p>
               <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={MOCK_DAY_DATA}>
                    <XAxis dataKey="dia" stroke="#4a5568" fontSize={10} axisLine={false} tickLine={false} />
                    <Bar dataKey="resultado" radius={[4, 4, 0, 0]}>
                      {MOCK_DAY_DATA.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.resultado > 0 ? '#60B4FF' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
               </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* 3. Seção: Vantagem Competitiva (Edge por Ativo) */}
        <section className="mb-32">
          <div className="flex items-center gap-4 mb-12">
            <div className="h-10 w-2 bg-emerald-500 rounded-full" />
            <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">Vantagem Competitiva (Edge)</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1 bg-[#161b22] border border-white/5 rounded-3xl p-6 h-[300px]">
               <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4">Alocação de Lucro por Ativo</p>
               <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={MOCK_ASSET_DATA}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {MOCK_ASSET_DATA.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
               </ResponsiveContainer>
            </div>

            <div className="order-1 lg:order-2 space-y-8 text-lg leading-relaxed">
              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <PieIcon className="w-5 h-5 text-emerald-400" /> Distribuição por Ativo
                </h3>
                <p>
                  Através da métrica <span className="text-white font-mono">by_asset</span>, o TT Terminal revela onde sua técnica realmente funciona. 
                </p>
                <p className="text-sm border-l-2 border-emerald-500/30 pl-4 italic text-gray-500">
                  Muitos traders perdem em 10 ativos o que ganharam em 2. O terminal isola o seu 'Edge' (vantagem), permitindo que você ignore o ruído e foque no que paga as contas.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Seção: Comportamental e Erros */}
        <section className="mb-32">
          <div className="flex items-center gap-4 mb-12">
            <div className="h-10 w-2 bg-amber-500 rounded-full" />
            <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">Behavioral Audit (Comportamental)</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div className="space-y-8 text-lg leading-relaxed">
              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <BrainCircuit className="w-5 h-5 text-amber-500" /> Auditoria de Erros e Setups
                </h3>
                <p>
                  O terminal rastreia <span className="text-white font-mono">errors_freq</span> e <span className="text-white font-mono">stops_freq</span>. 
                </p>
                <p className="text-sm bg-amber-500/5 p-4 rounded-lg border border-amber-500/10 text-amber-500 font-medium leading-relaxed">
                  Não auditamos apenas o dinheiro, mas o comportamento. Se o erro 'Entrada Antecipada' aparece em 40% dos seus stops, o problema não é o mercado, é a sua disciplina. O TT Terminal torna esse erro impossível de ignorar.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <Calendar className="w-5 h-5 text-amber-500" /> Sequências (Streaks)
                </h3>
                <p>
                  O rastreio de <span className="text-white italic">Winning/Losing Streaks</span> serve para calibrar seu tamanho de posição. Sequências de perdas são estatisticamente certas; o terminal garante que você sobreviva a elas sem quebrar o psicológico.
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="p-6 bg-[#161b22] border border-white/5 rounded-3xl shadow-2xl">
                <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                  <AlertTriangle className="w-3 h-3 text-amber-500" /> Audit Behavioral
                </h4>
                <div className="space-y-4">
                   <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
                      <span className="text-[10px] font-bold uppercase">Entrada Antecipada</span>
                      <span className="text-amber-500 font-black">42% dos Erros</span>
                   </div>
                   <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl border border-white/5">
                      <span className="text-[10px] font-bold uppercase">Overtrading</span>
                      <span className="text-rose-500 font-black">15% dos Erros</span>
                   </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Seção: Gestão de Risco e Drawdown */}
        <section className="mb-32">
          <div className="flex items-center gap-4 mb-12">
            <div className="h-10 w-2 bg-rose-500 rounded-full" />
            <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">Gestão de Risco e Drawdown</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1 relative">
              <div className="aspect-video bg-[#161b22] border border-white/5 rounded-3xl p-8 overflow-hidden group">
                 <div className="absolute inset-0 flex items-end p-8 opacity-20">
                    <div className="w-full h-full border-l border-b border-gray-700 relative">
                       <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                          <path d="M 0 90 L 10 85 L 20 88 L 30 70 L 40 75 L 50 60 L 60 40 L 70 45 L 80 30 L 90 35 L 100 10" fill="none" stroke="#60B4FF" strokeWidth="2" />
                       </svg>
                    </div>
                 </div>
                 <div className="relative z-10 flex flex-col h-full justify-between">
                    <div>
                      <h4 className="text-white font-bold uppercase text-xs tracking-widest mb-1">Equity Curve (Curva de Patrimônio)</h4>
                      <p className="text-[10px] text-gray-500 uppercase font-black">Visualização de Volatilidade de Conta</p>
                    </div>
                    <div className="space-y-2">
                       <div className="flex justify-between text-[10px] uppercase font-bold text-emerald-400">
                          <span>Max Streak Ganhos</span>
                          <span>8 Trades</span>
                       </div>
                       <div className="flex justify-between text-[10px] uppercase font-bold text-rose-500">
                          <span>Max Streak Perdas</span>
                          <span>3 Trades</span>
                       </div>
                    </div>
                 </div>
              </div>
            </div>

            <div className="order-1 lg:order-2 space-y-8 text-lg leading-relaxed">
              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <LineChart className="w-5 h-5 text-rose-500" /> Leitura de Volatilidade
                </h3>
                <p>
                  A <span className="text-white italic">Equity Curve</span> não serve apenas para ver o lucro subir. Ela é o seu sensor de <strong>sobrecarga emocional</strong>. 
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <ShieldAlert className="w-5 h-5 text-rose-500" /> Proteção de Capital
                </h3>
                <p>
                  O terminal ajuda a identificar o momento exato de reduzir a mão ou parar de operar temporariamente para proteger o capital acumulado.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Seção: MFE, MAE e Eficiência de Saída */}
        <section className="mb-32">
          <div className="flex items-center gap-4 mb-12">
            <div className="h-10 w-2 bg-[#60B4FF] rounded-full" />
            <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">MFE, MAE e Eficiência de Saída</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 text-lg leading-relaxed">
              <div className="space-y-6">
                <div>
                  <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm mb-2">
                    <ShieldAlert className="w-5 h-5 text-rose-500" /> MAE (Maximum Adverse Excursion)
                  </h3>
                  <p className="text-gray-400">
                    O <span className="text-white">MAE</span> mede o "calor" da operação. Ele registra o ponto máximo de prejuízo flutuante que o trade atingiu antes de fechar ou reverter.
                  </p>
                  <p className="text-sm text-gray-500 mt-2 italic">
                    <strong>Uso Prático:</strong> Se o seu MAE médio é de -0.5R mas seu Stop Loss é de -1R, você está perdendo eficiência. O TT Terminal sugere o ajuste fino do risco para maximizar sua alavancagem segura.
                  </p>
                </div>

                <div>
                  <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm mb-2">
                    <TrendingUp className="w-5 h-5 text-emerald-400" /> MFE (Maximum Favorable Excursion)
                  </h3>
                  <p className="text-gray-400">
                    O <span className="text-white">MFE</span> registra o lucro máximo alcançado durante o trade. Ele é a base para calcular a sua <span className="text-white">Eficiência de Saída</span>.
                  </p>
                  <p className="text-sm border-l-2 border-[#60B4FF]/30 pl-4 mt-2 italic text-gray-500">
                    Se um trade atingiu +4R (MFE) mas você fechou com +1R, sua Eficiência de Saída é de 25%. O terminal expõe a "hesitação do trader" e ajuda a combater o medo de devolver lucro.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-[#161b22] border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Activity className="w-32 h-32 text-[#60B4FF]" />
               </div>
               <div className="relative z-10 space-y-6">
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Média MFE</p>
                      <p className="text-3xl font-black text-emerald-400 font-mono-data">+3.2R</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Média MAE</p>
                      <p className="text-3xl font-black text-rose-500 font-mono-data">-0.6R</p>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                     <div className="h-full bg-[#60B4FF]" style={{ width: '68%' }} />
                  </div>
                  <p className="text-[10px] font-bold text-center uppercase text-gray-500 tracking-[0.2em]">
                    Eficiência de Saída: 68%
                  </p>
               </div>
            </div>
          </div>
        </section>

        {/* 7. Seção: Calendário e Lições */}
        <section className="mb-32">
          <div className="flex items-center gap-4 mb-12">
            <div className="h-10 w-2 bg-purple-500 rounded-full" />
            <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">Calendário e Lições Aprendidas</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div className="space-y-8 text-lg leading-relaxed">
              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <Calendar className="w-5 h-5 text-purple-400" /> Heatmap de Performance
                </h3>
                <p>
                  O Calendário do TT Terminal não é uma agenda; é um <strong>mapa comportamental</strong>. 
                </p>
                <p className="text-sm text-gray-500 italic">
                  Identifique a 'Sexta-feira de Fúria' — aquele dia em que, após uma semana lucrativa, você devolve tudo por excesso de confiança ou cansaço. A visão mensal revela se você é consistente ou apenas teve sorte em uma sequência.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                  <Info className="w-5 h-5 text-purple-400" /> Base de Conhecimento (Lições)
                </h3>
                <p>
                  Cada trade encerrado permite registrar uma <span className="text-white">Lição do Dia</span>. O sistema transforma erros individuais em uma biblioteca de aprendizado institucional.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 p-4 bg-[#161b22] border border-white/5 rounded-2xl">
               {[...Array(31)].map((_, i) => {
                 const intensities = [
                   'bg-emerald-500/10', 'bg-emerald-500/30', 'bg-emerald-500/60', 'bg-emerald-500/90',
                   'bg-rose-500/20', 'bg-rose-500/50', 'bg-white/5'
                 ];
                 const intensity = intensities[Math.floor(Math.random() * intensities.length)];
                 return (
                   <div key={i} className={`aspect-square rounded-md ${intensity} border border-white/5 transition-transform hover:scale-110 cursor-help`} />
                 );
               })}
               <div className="col-span-7 mt-4 flex justify-between text-[8px] font-black text-gray-600 uppercase tracking-widest">
                  <span>Prejuízo</span>
                  <span>Consistência Mensal</span>
                  <span>Lucro</span>
               </div>
            </div>
          </div>
        </section>

        {/* 8. Seção: O Cérebro - IA Mentor */}
        <section className="mb-32">
          <div className="flex items-center gap-4 mb-12">
            <div className="h-10 w-2 bg-blue-500 rounded-full animate-pulse" />
            <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">O Cérebro: IA Mentor</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            <div className="space-y-8 text-lg leading-relaxed">
              <div className="space-y-6">
                <div className="p-6 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
                  <h3 className="text-blue-400 font-bold flex items-center gap-2 uppercase tracking-widest text-sm mb-4">
                    <BrainCircuit className="w-5 h-5" /> Simbiose de Dados e Emoção
                  </h3>
                  <p className="text-gray-300">
                    Diferente de IAs genéricas, o <span className="text-white">IA Mentor</span> correlaciona o que está no gráfico com o que está na sua mente.
                  </p>
                  <p className="text-sm text-gray-500 mt-4 italic">
                    Ele cruza, por exemplo, um <span className="text-white">MAE elevado</span> em operações de Breakout com suas notas de <span className="text-rose-400">"Ansiedade"</span> no diário. O resultado é um diagnóstico comportamental preciso: você está hesitando na entrada e entrando "atrasado" por medo, o que destrói sua vantagem estatística.
                  </p>
                </div>

                <div className="space-y-4">
                   <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                      <Sparkles className="w-5 h-5 text-blue-400" /> O Fim da Curva de Aprendizado Solitária
                   </h3>
                   <p className="text-gray-400">
                      Ter o IA Mentor é como ter um <span className="text-white">gestor de fundo de hedge</span> sentado ao seu lado 24/7. Ele audita cada clique, impedindo que você caia em armadilhas de "vingança contra o mercado" e garantindo que você siga o plano que VOCÊ mesmo desenhou.
                   </p>
                </div>

                <div className="space-y-4">
                   <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                      <Target className="w-5 h-5 text-blue-400" /> Análise Preditiva e Sugestiva
                   </h3>
                   <p className="text-gray-400">
                      Com base na sua <span className="text-white">Expectativa Matemática real</span>, a IA sugere ajustes dinâmicos. Se o seu Profit Factor está caindo, ela não apenas avisa; ela sugere qual variável do seu setup (horário, ativo ou R:R) deve ser ajustada para retornar à lucratividade.
                   </p>
                </div>
              </div>
            </div>

            {/* Mock Chat UI */}
            <div className="space-y-4 sticky top-24">
               <div className="p-4 bg-[#161b22] border border-blue-500/20 rounded-2xl rounded-br-none max-w-[90%] ml-auto shadow-xl">
                  <p className="text-xs text-blue-100 font-medium">"Sinto que estou perdendo boas oportunidades por medo. Meus dados confirmam isso?"</p>
               </div>
               <div className="p-5 bg-slate-900 border border-white/5 rounded-2xl rounded-bl-none shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-2 opacity-5">
                    <BrainCircuit className="w-20 h-20 text-blue-500" />
                  </div>
                  <div className="flex items-center gap-2 mb-3 text-blue-400 font-bold text-[10px] uppercase tracking-[0.2em]">
                    <Shield className="w-3 h-3" /> IA Mentor
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed mb-4">
                    "Sim, Trader. Notei que sua **Eficiência de Saída** subiu para 85%, mas seu **Win Rate** caiu para 30%. Você está fechando trades lucrativos cedo demais e deixando os prejuízos atingirem o stop total. Seu medo está custando 1.2R de lucro médio por trade. Tente reduzir o lote em 50% até recuperar a confiança na execução."
                  </p>
                  <div className="flex gap-2">
                    <div className="px-2 py-1 bg-blue-500/10 rounded text-[9px] text-blue-300 border border-blue-500/20 uppercase font-bold">Diagnóstico Efetuado</div>
                    <div className="px-2 py-1 bg-emerald-500/10 rounded text-[9px] text-emerald-300 border border-emerald-500/20 uppercase font-bold">Sugestão Ativa</div>
                  </div>
               </div>
               <p className="text-[10px] text-center text-gray-600 uppercase font-black tracking-widest mt-4">
                  Seu Plano de Voo para a Consistência, auditado por IA.
               </p>
            </div>
          </div>
        </section>

        {/* 9. Seção: A Biblioteca */}
        <section className="mb-32">
          <div className="flex items-center gap-4 mb-12">
            <div className="h-10 w-2 bg-emerald-500 rounded-full" />
            <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">A Biblioteca: Seu QG Intelectual</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                 <div className="p-4 bg-[#161b22] border border-white/5 rounded-2xl">
                    <BookOpen className="w-6 h-6 text-emerald-400 mb-2" />
                    <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-1">Metodologias</h4>
                    <p className="text-[10px] text-gray-500 italic">SMC, ICT, Wyckoff...</p>
                 </div>
                 <div className="p-4 bg-[#161b22] border border-white/5 rounded-2xl">
                    <Activity className="w-6 h-6 text-emerald-400 mb-2" />
                    <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-1">Setups</h4>
                    <p className="text-[10px] text-gray-500 italic">Breakouts, Reversão...</p>
                 </div>
              </div>
              <div className="p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-3xl">
                 <p className="text-gray-400 leading-relaxed">
                   A <span className="text-white">Biblioteca</span> é onde você alimenta o Mentor com o seu contexto operacional. Ao registrar seus métodos e estudos, a IA passa a falar a sua língua técnica, analisando se você está aplicando corretamente a teoria na prática do gráfico.
                 </p>
              </div>
            </div>

            <div className="order-1 lg:order-2 space-y-8 text-lg leading-relaxed">
               <div className="space-y-4">
                  <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                    <Zap className="w-5 h-5 text-emerald-400" /> Estudo Ativo e Aplicado
                  </h3>
                  <p>
                    Não basta ler um livro; você precisa dominar o conceito. A Biblioteca serve como um centro de estudos onde o trader revisita sua base técnica enquanto a IA ajuda a aplicar essa teoria na prática do gráfico.
                  </p>
                  <p className="text-sm text-gray-500 border-l-2 border-emerald-500/30 pl-4 italic">
                    Se você estuda 'Candle Range Theory', a IA usará essa terminologia e esses critérios específicos para auditar seus setups de entrada.
                  </p>
               </div>
            </div>
          </div>

          {!showHodler && (
            <div className="mt-16 flex justify-center">
              <button 
                onClick={scrollToHodler}
                className="flex items-center gap-2 px-8 py-4 bg-white/5 text-white font-bold uppercase text-xs rounded-2xl border border-white/10 hover:bg-white/10 hover:border-[#60B4FF]/50 transition-all group animate-bounce"
              >
                  Entender Módulo Hodler
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-y-1 group-hover:translate-x-1 transition-transform rotate-90" />
              </button>
            </div>
          )}
        </section>

        {/* 10. Seção: Módulo Hodler */}
        {showHodler && (
          <section ref={hodlerRef} className="mb-32 pt-16 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            <div className="flex items-center gap-4 mb-12">
              <div className="h-10 w-2 bg-gold rounded-full shadow-[0_0_15px_rgba(255,215,0,0.5)]" />
              <h2 className="text-3xl font-black text-white uppercase italic tracking-tight">Módulo Hodler: Gestão de Patrimônio Soberana</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
              <div className="space-y-12">
                <div className="space-y-6">
                  <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                    <Scale className="w-5 h-5 text-gold" /> Filosofia de Acúmulo e Soberania
                  </h3>
                  <p className="text-lg leading-relaxed text-gray-300">
                    O investidor de elite entende que o Módulo Hodler não é sobre o preço de amanhã, mas sobre a <span className="text-white font-bold">quantidade de ativos acumulada para a próxima década</span>. No TT Terminal, o foco muda da oscilação diária para a construção de <span className="text-gold uppercase font-black tracking-widest">Soberania Financeira</span>.
                  </p>
                  <div className="p-6 bg-gold/5 border border-gold/10 rounded-3xl italic text-sm text-gray-400">
                    "O ruído do mercado é o inimigo da riqueza. O sistema filtra o pânico e foca na tese de longo prazo."
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                    <History className="w-5 h-5 text-gold" /> DCA Profissional (Dollar Cost Averaging)
                  </h3>
                  <p className="text-gray-400 leading-relaxed">
                    O sistema valida matematicamente sua estratégia de compras fracionadas. Ele mostra como cada aporte em momentos de "medo extremo" baixa seu <span className="text-white">Custo de Aquisição</span> real, transformando quedas de mercado em oportunidades de aceleração patrimonial.
                  </p>
                </div>
              </div>

              <div className="space-y-12">
                <div className="space-y-4">
                  <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                    <Briefcase className="w-5 h-5 text-gold" /> Alocação Estratégica vs. Aposta
                  </h3>
                  <p className="text-lg leading-relaxed">
                    Ter uma <span className="text-white font-mono">Alocação Alvo</span> é o que separa o investidor institucional do amador. O <span className="text-gold">Gap de Alocação</span> é o seu indicador mestre: se um ativo desvia da sua meta, o sistema te diz se você deve rebalancear ou apenas observar a valorização.
                  </p>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-4 shadow-2xl">
                     <div className="space-y-2">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                           <span>Bitcoin (BTC)</span>
                           <span className="text-emerald-400">Rebalancear: +2.5%</span>
                        </div>
                        <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden flex">
                           <div className="h-full bg-gold" style={{ width: '40%' }} />
                           <div className="h-full bg-emerald-500/50" style={{ width: '5%' }} />
                        </div>
                        <div className="flex justify-between text-[8px] text-gray-500 font-bold uppercase">
                           <span>Alvo: 40%</span>
                           <span>Real: 42.5%</span>
                        </div>
                     </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-white font-bold flex items-center gap-2 uppercase tracking-widest text-sm">
                    <Shield className="w-5 h-5 text-gold" /> Visão Multigeracional
                  </h3>
                  <p className="text-gray-400 leading-relaxed">
                    Construir riqueza requer <span className="text-white">paciência estatística</span>. O Módulo Hodler foi desenhado para reduzir o ruído emocional, permitindo que você mantenha o sangue frio durante drawdowns severos, focando na solidez da sua alocação estratégica.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Footer Seção / CTA */}
        <section className="text-center bg-gradient-to-b from-[#161b22] to-[#0e1117] rounded-[3rem] p-16 border border-white/5 shadow-2xl relative overflow-hidden">
           <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-1 bg-gradient-to-r from-transparent via-[#60B4FF] to-transparent" />
           
           <h2 className="text-4xl md:text-5xl font-black text-white uppercase italic mb-6 tracking-tighter">
             Dados sem contexto são apenas números. <br />
             <span className="text-[#60B4FF]">Consistência é sobre clareza.</span>
           </h2>
           
           <p className="text-gray-400 max-w-2xl mx-auto mb-10 text-lg font-medium leading-relaxed">
             O TT Terminal cuida tanto do seu "pão de cada dia" quanto da sua aposentadoria. Unifique sua jornada operacional em um único ecossistema de elite.
           </p>
           
           <div className="flex flex-col md:flex-row justify-center gap-6">
              <Link to="/planos" className="group flex items-center justify-center gap-3 px-10 py-5 bg-[#60B4FF] text-[#0e1117] font-black uppercase text-sm rounded-2xl shadow-2xl shadow-blue-500/40 hover:scale-105 hover:bg-white transition-all">
                 <Zap className="w-5 h-5 fill-current" /> Começar Agora
                 <ArrowUpRight className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </Link>
              <Link to="/login" className="flex items-center justify-center gap-3 px-10 py-5 bg-white/5 text-white font-black uppercase text-sm rounded-2xl border border-white/10 hover:bg-white/10 transition-all">
                 Acessar Terminal
              </Link>
           </div>
           
           <p className="mt-8 text-[10px] text-gray-600 uppercase font-bold tracking-[0.4em]">
              Seu Futuro Operacional começa com Dados Institucionais.
           </p>
        </section>

      </div>
    </div>
  );
};

export default Sobre;
