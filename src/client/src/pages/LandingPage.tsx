import { Bot, LineChart, ShieldCheck, BookOpen, ChevronRight, GraduationCap, MonitorDot } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      title: "Arquitetura RAG",
      description: "Integração direta com a base de conhecimento da mentoria para respostas técnicas ultra-precisas.",
      icon: Bot,
      image: "/src/assets/IA1.png"
    },
    {
      title: "Auditoria de Disciplina",
      description: "Validação algorítmica de checklists operacionais e identificação de desvios antes da entrada.",
      icon: ShieldCheck,
      image: "/src/assets/IA2.png"
    }
  ];

  const dashboards = [
    { title: "Métricas Institucionais", img: "/src/assets/dashboard1.png" },
    { title: "Análise Temporal", img: "/src/assets/dashboard2.png" },
    { title: "Mapeamento de Erros", img: "/src/assets/dashboard3.png" },
    { title: "Exposição e Risco", img: "/src/assets/dashboard4.png" },
  ];

  return (
    <div className="space-y-24 animate-in fade-in duration-1000">
      {/* Hero Section */}
      <section className="text-center space-y-8 pt-12">
        <h1 className="text-6xl font-extrabold tracking-tight">
          O Terminal de Performance que <br />
          <span className="text-gradient">Escala sua Mentoria</span>
        </h1>
        <p className="text-xl text-gray-400 max-w-3xl mx-auto leading-relaxed">
          Software especializado para auditoria técnica e gestão escalável de mentorados de trading, 
          unindo Inteligência Artificial e dados reais.
        </p>
        <div className="flex justify-center pt-4">
          <button 
            onClick={() => navigate('/login')}
            className="group relative px-8 py-4 bg-gradient-premium text-dark font-bold rounded-2xl flex items-center gap-3 hover:scale-105 transition-all duration-300 shadow-2xl shadow-emerald-500/20"
          >
            Começar Agora
            <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      {/* IA Section */}
      <section className="space-y-12">
        <div className="flex items-center gap-4">
          <MonitorDot className="text-emerald-400 w-8 h-8" />
          <h2 className="text-3xl font-bold">Inteligência Artificial</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {features.map((feature, idx) => (
            <div key={idx} className="glass p-8 rounded-3xl space-y-6 glass-hover group">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/5 rounded-xl text-emerald-400">
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold">{feature.title}</h3>
              </div>
              <div className="aspect-video rounded-2xl overflow-hidden border border-white/5 bg-black/40">
                <img src={feature.image} alt={feature.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>
              <p className="text-gray-400 leading-relaxed italic border-l-2 border-emerald-500/50 pl-4">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Dashboards Section */}
      <section className="space-y-12">
        <div className="flex items-center gap-4">
          <LineChart className="text-blue-500 w-8 h-8" />
          <h2 className="text-3xl font-bold">Dashboards de Performance</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {dashboards.map((dash, idx) => (
            <div key={idx} className="glass rounded-2xl overflow-hidden glass-hover group">
              <div className="aspect-[4/3] overflow-hidden bg-black/40">
                <img src={dash.img} alt={dash.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              </div>
              <div className="p-4 bg-white/5 border-t border-white/5">
                <span className="text-sm font-medium text-gray-300">{dash.title}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Two Column Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Mentor Area */}
        <section className="glass p-10 rounded-3xl space-y-6 glass-hover">
           <div className="flex items-center gap-4">
            <GraduationCap className="text-purple-400 w-8 h-8" />
            <h2 className="text-2xl font-bold">Painel do Mentor</h2>
          </div>
          <p className="text-gray-400">
            Supervisão centralizada do desempenho técnico de todos os alunos. Feedbacks de alta precisão baseados em dados reais.
          </p>
          <img src="/src/assets/Areadomentor.png" alt="Área do Mentor" className="rounded-2xl border border-white/10 shadow-2xl" />
        </section>

        {/* Educational Area */}
        <section className="glass p-10 rounded-3xl space-y-6 glass-hover">
           <div className="flex items-center gap-4">
            <BookOpen className="text-orange-400 w-8 h-8" />
            <h2 className="text-2xl font-bold">Módulo Educacional</h2>
          </div>
          <p className="text-gray-400">
            Biblioteca centralizada e gestão de ativos educacionais. Toda a estrutura para evolução do aluno em um único ecossistema.
          </p>
          <img src="/src/assets/Educacional1.png" alt="Educacional" className="rounded-2xl border border-white/10 shadow-2xl" />
        </section>
      </div>
      
      <footer className="py-12 border-t border-white/5 text-center">
        <p className="text-gray-500">© 2026 TT Trading Journal | Elite Performance System</p>
      </footer>
    </div>
  );
};

export default LandingPage;
