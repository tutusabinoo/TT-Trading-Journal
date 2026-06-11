import React, { useState, useEffect, useContext } from 'react';
import { BookOpen, Brain, ShieldAlert, LineChart, TrendingUp, Layers, ChevronDown, ChevronRight, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AuthContext } from '../contexts/AuthContext';

type TabId = 'psicologia' | 'risco' | 'tecnica' | 'grafica' | 'institucional' | 'elliot';

interface Tab {
  id: TabId;
  label: string;
  icon: React.ElementType;
}

const TABS: Tab[] = [
  { id: 'psicologia', label: 'Psicologia', icon: Brain },
  { id: 'risco', label: 'Gestão de Risco', icon: ShieldAlert },
  { id: 'tecnica', label: 'Análise Técnica', icon: LineChart },
  { id: 'grafica', label: 'Análise Gráfica', icon: TrendingUp },
  { id: 'institucional', label: 'Análise Institucional', icon: BookOpen },
  { id: 'elliot', label: 'Ondas de Elliot', icon: Layers },
];

interface Episode {
  title: string;
  body: string;
  isKeyConcept: boolean;
}

interface InstitutionalData {
  episodes: Episode[];
  dictionary: string | null;
}

const BibliotecaPage: React.FC = () => {
  const { token } = useContext(AuthContext) || {};
  const [activeTab, setActiveTab] = useState<TabId>('institucional');
  const [data, setData] = useState<InstitutionalData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedEpisodes, setExpandedEpisodes] = useState<Set<number>>(new Set());
  const [dictionaryExpanded, setDictionaryExpanded] = useState(false);

  useEffect(() => {
    if (activeTab === 'institucional' && !data && token) {
      fetchInstitutionalContent();
    }
  }, [activeTab, token]);

  const fetchInstitutionalContent = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/v1/library/institutional-content', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!response.ok) {
        throw new Error('Falha ao buscar o conteúdo institucional.');
      }
      
      const result = await response.json();
      setData(result);
      // Expand the first episode by default
      if (result.episodes && result.episodes.length > 0) {
        setExpandedEpisodes(new Set([0]));
      }
    } catch (err: any) {
      setError(err.message || 'Erro desconhecido');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleEpisode = (index: number) => {
    setExpandedEpisodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const renderInstitucional = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center p-20 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin mr-3 text-blue-500" />
          <span className="italic uppercase tracking-widest text-sm">Carregando Base de Conhecimento...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="p-10 text-center">
          <div className="inline-block bg-red-900/20 border border-red-500/30 rounded-xl p-6">
            <ShieldAlert className="w-10 h-10 text-red-500 mx-auto mb-3" />
            <p className="text-red-400 font-medium">{error}</p>
          </div>
        </div>
      );
    }

    if (!data) return null;

    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-3">
            <BookOpen className="text-blue-500" /> Base de Conhecimento Institucional (SMC/ICT)
          </h2>
          <p className="text-slate-400">
            Abaixo estão os resumos dos conceitos fundamentais utilizados pela nossa IA Mentor, organizados de forma prática para sua leitura e revisão.
          </p>
          <div className="h-px bg-slate-800 w-full mt-6"></div>
        </div>

        {(Array.isArray(data.episodes) ? data.episodes : []).map((ep, index) => {
          const isExpanded = expandedEpisodes.has(index);
          return (
            <div key={index} className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden transition-all hover:border-slate-700">
              <button 
                onClick={() => toggleEpisode(index)}
                className="w-full flex items-center justify-between p-5 text-left bg-slate-900/80 hover:bg-slate-800/80 transition-colors"
              >
                <span className="font-bold text-slate-200 text-lg">{ep.title}</span>
                {isExpanded ? <ChevronDown className="text-slate-500" /> : <ChevronRight className="text-slate-500" />}
              </button>
              
              {isExpanded && (
                <div className="p-6 border-t border-slate-800 bg-slate-950/30">
                  {ep.isKeyConcept && (
                    <div className="mb-6 bg-blue-900/20 border border-blue-500/30 rounded-lg p-4 flex items-start gap-3">
                      <span className="text-blue-400 text-xl">💡</span>
                      <div>
                        <strong className="text-blue-400 uppercase tracking-wider text-xs block mb-1">Conceito Chave</strong>
                        <p className="text-slate-300 text-sm">Preste atenção extra neste tópico, pois constitui um dos pilares do Smart Money Concepts.</p>
                      </div>
                    </div>
                  )}
                  <div className="prose prose-invert prose-slate max-w-none prose-h4:text-blue-400 prose-h4:font-bold prose-h4:mt-6 prose-h4:mb-3 prose-strong:text-emerald-400 prose-p:leading-relaxed">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {ep.body}
                    </ReactMarkdown>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {data.dictionary && (
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden mt-8">
            <button 
              onClick={() => setDictionaryExpanded(!dictionaryExpanded)}
              className="w-full flex items-center justify-between p-5 text-left bg-slate-900/80 hover:bg-slate-800/80 transition-colors"
            >
              <span className="font-bold text-slate-200 text-lg">📊 Dicionário Institucional e Filtros (SMC)</span>
              {dictionaryExpanded ? <ChevronDown className="text-slate-500" /> : <ChevronRight className="text-slate-500" />}
            </button>
            
            {dictionaryExpanded && (
              <div className="p-6 border-t border-slate-800 bg-slate-950/30">
                <h3 className="text-lg font-bold text-white mb-2">Resumo de Termos</h3>
                <p className="text-slate-400 mb-6 text-sm">
                  Aqui estão conceitos diretos para consulta rápida de Order Blocks, CHoCH, BoS, e regras de filtro de entrada.
                </p>
                <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-sm text-slate-300 font-mono">
                    {data.dictionary}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderPlaceholder = (label: string) => (
    <div className="flex flex-col items-center justify-center py-32 px-4 animate-in fade-in zoom-in-95 duration-300">
      <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-6 shadow-xl">
        <ShieldAlert className="w-8 h-8 text-slate-500" />
      </div>
      <h3 className="text-xl font-bold text-white mb-2">{label}</h3>
      <p className="text-slate-400 text-center max-w-md">
        Módulo em desenvolvimento. Em breve novos conteúdos de elite estruturados para elevar sua precisão.
      </p>
    </div>
  );

  return (
    <div className="p-8 max-w-6xl mx-auto min-h-screen">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-white uppercase italic tracking-tight mb-2">Biblioteca Técnica</h1>
        <p className="text-slate-400">Central de estudos e material didático oficial do TT Terminal.</p>
      </div>

      <div className="flex space-x-1 overflow-x-auto pb-4 mb-8 border-b border-slate-800 scrollbar-thin scrollbar-thumb-slate-700">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 rounded-t-lg font-medium transition-all whitespace-nowrap border-b-2 ${
                isActive 
                  ? 'bg-slate-900/80 text-blue-400 border-blue-500' 
                  : 'text-slate-500 hover:text-slate-300 hover:bg-slate-900/40 border-transparent'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="pb-20">
        {activeTab === 'institucional' ? renderInstitucional() : renderPlaceholder(TABS.find(t => t.id === activeTab)?.label || '')}
      </div>
    </div>
  );
};

export default BibliotecaPage;
