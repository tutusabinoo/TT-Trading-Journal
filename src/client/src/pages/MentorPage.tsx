import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { 
  Bot, 
  Send, 
  User, 
  Terminal, 
  Trash2, 
  ShieldAlert, 
  Activity, 
  BookOpen, 
  ChevronRight,
  Database,
  Cpu
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface UserMetrics {
  win_rate: number;
  total_r: number;
  expectancy: number;
}

const MentorPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<UserMetrics | null>(null);
  const [lastLessons, setLastLessons] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadData = async () => {
    try {
      const token = await user?.getIdToken();
      const headers = { Authorization: `Bearer ${token}` };

      // Load Credits
      const credRes = await axios.get(`${API_URL}/api/v1/mentor/credits`, { headers });
      setCredits(credRes.data.credits);

      // Load History
      const histRes = await axios.get(`${API_URL}/api/v1/mentor/history`, { headers });
      if (histRes.data && histRes.data.length > 0) {
        setMessages(histRes.data);
      } else {
        setMessages([{
          role: 'assistant',
          content: 'Olá, Trader. Sou o Mentor do TT Terminal. Estou com acesso às estatísticas da sua conta ativa. Você pode conversar comigo para que eu analise sua performance usando os conceitos de SMC e ICT!',
          timestamp: new Date().toISOString()
        }]);
      }

      // Load Metrics
      const dashRes = await axios.get(`${API_URL}/api/v1/dashboard/summary`, { headers });
      setMetrics({
        win_rate: dashRes.data.win_rate,
        total_r: dashRes.data.total_r,
        expectancy: dashRes.data.expectancy
      });

      // Load Last Trades for Lessons
      const tradesRes = await axios.get(`${API_URL}/api/v1/trades`, { headers });
      const lessons = tradesRes.data
        .filter((t: any) => t.licao_do_dia || t.licao)
        .map((t: any) => t.licao_do_dia || t.licao)
        .slice(0, 5);
      setLastLessons(lessons);

    } catch (error) {
      console.error("Erro ao carregar dados do mentor:", error);
    }
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const handleClearHistory = async () => {
    if (!window.confirm("Deseja limpar todo o histórico de auditoria? Os créditos não serão afetados.")) return;
    
    try {
      const token = await user?.getIdToken();
      await axios.delete(`${API_URL}/api/v1/mentor/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages([{
        role: 'assistant',
        content: 'Auditoria reiniciada. Como posso ajudar em sua jornada operacional hoje?',
        timestamp: new Date().toISOString()
      }]);
    } catch (error) {
      console.error("Erro ao limpar histórico:", error);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userQuery = input;
    const userMessage: Message = {
      role: 'user',
      content: userQuery,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    // Placeholder for assistant
    setMessages(prev => [...prev, { 
      role: 'assistant', 
      content: '', 
      timestamp: new Date().toISOString() 
    }]);

    try {
      const token = await user?.getIdToken();
      const response = await fetch(`${API_URL}/api/v1/mentor/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          message: userQuery, 
          history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })) 
        })
      });

      if (!response.ok) throw new Error("Falha na stream");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value);
          accumulatedText += chunk;
          
          setMessages(prev => {
            const newMsgs = [...prev];
            newMsgs[newMsgs.length - 1].content = accumulatedText;
            return newMsgs;
          });
        }
      }
      
      // Update credits after success
      const credRes = await axios.get(`${API_URL}/api/v1/mentor/credits`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCredits(credRes.data.credits);

    } catch (error) {
      console.error("Erro na stream:", error);
      setMessages(prev => {
        const newMsgs = [...prev];
        newMsgs[newMsgs.length - 1].content = "⚠️ [SISTEMA] Falha na conexão com o kernel do Mentor. Tente novamente.";
        return newMsgs;
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-100px)] overflow-hidden font-mono bg-slate-950 text-slate-300">
      {/* Sidebar de Auditoria */}
      <aside className="w-80 border-r border-slate-800 bg-slate-900/50 p-6 flex flex-col gap-8 hidden lg:flex">
        <div>
          <div className="flex items-center gap-2 text-[#60B4FF] mb-4">
            <Activity className="w-5 h-5" />
            <h2 className="text-sm font-black uppercase tracking-widest">Auditoria de Conta</h2>
          </div>
          <div className="space-y-4">
            <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Win Rate</span>
              <div className="text-2xl font-black text-white">{metrics?.win_rate.toFixed(1)}%</div>
            </div>
            <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Performance Total</span>
              <div className={`text-2xl font-black ${metrics && metrics.total_r >= 0 ? 'text-[#60B4FF]' : 'text-slate-500'}`}>
                {metrics?.total_r.toFixed(1)}R
              </div>
            </div>
            <div className="bg-slate-950/50 border border-slate-800 p-4 rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Fichas Disponíveis</span>
              <div className="text-2xl font-black text-yellow-500">{credits ?? '--'}</div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="flex items-center gap-2 text-slate-500 mb-4">
            <BookOpen className="w-5 h-5" />
            <h2 className="text-sm font-black uppercase tracking-widest">Base de Dados</h2>
          </div>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-hide">
            {lastLessons.map((lesson, i) => (
              <div key={i} className="text-[11px] leading-relaxed p-3 bg-slate-950/30 border border-slate-800 rounded-lg text-slate-400">
                <ChevronRight className="w-3 h-3 inline mr-1 text-[#60B4FF]" />
                {lesson}
              </div>
            ))}
            {lastLessons.length === 0 && (
              <div className="text-[11px] text-slate-600 italic">Nenhuma lição indexada.</div>
            )}
          </div>
        </div>

        <button 
          onClick={handleClearHistory}
          className="flex items-center justify-center gap-2 py-3 bg-slate-950 hover:bg-red-500/10 border border-slate-800 hover:border-red-500/20 rounded-xl text-slate-500 hover:text-red-500 transition-all text-xs font-bold uppercase tracking-widest"
        >
          <Trash2 className="w-4 h-4" />
          Resetar Contexto
        </button>
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col relative bg-slate-950">
        {/* Console Header */}
        <div className="h-12 border-b border-slate-900 bg-slate-900/20 flex items-center px-6 justify-between">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/30" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/30" />
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/20 border border-emerald-500/30" />
            </div>
            <div className="h-4 w-px bg-slate-800 mx-2" />
            <div className="flex items-center gap-2 text-slate-500 text-[10px] font-bold uppercase tracking-widest">
              <Terminal className="w-3.5 h-3.5" />
              Alpha Cripto Auditor v2.5.0
            </div>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest text-slate-600">
            <span className="flex items-center gap-1.5">
              <Database className="w-3 h-3" />
              RAG: Online
            </span>
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3 h-3" />
              Kernel: Gemini-2.0
            </span>
          </div>
        </div>

        {/* Message List */}
        <div 
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-hide"
        >
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  msg.role === 'user' 
                    ? 'bg-slate-800/50 border-slate-700' 
                    : 'bg-[#60B4FF]/10 border-[#60B4FF]/20'
                }`}>
                  {msg.role === 'user' ? <User className="w-4 h-4 text-slate-400" /> : <Bot className="w-4 h-4 text-[#60B4FF]" />}
                </div>
                
                <div className={`flex flex-col gap-2 max-w-[85%] ${msg.role === 'user' ? 'items-end' : ''}`}>
                  <div className={`p-5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user' 
                      ? 'bg-slate-900 border border-slate-800 text-slate-200' 
                      : 'bg-slate-900/30 border border-slate-800/50 text-slate-300'
                  }`}>
                    {msg.content || (
                      <div className="flex gap-1 py-1">
                        <div className="w-1.5 h-1.5 bg-[#60B4FF] rounded-full animate-bounce" />
                        <div className="w-1.5 h-1.5 bg-[#60B4FF] rounded-full animate-bounce [animation-delay:0.2s]" />
                        <div className="w-1.5 h-1.5 bg-[#60B4FF] rounded-full animate-bounce [animation-delay:0.4s]" />
                      </div>
                    )}
                  </div>
                  <span className="text-[9px] font-bold text-slate-700 uppercase tracking-tighter">
                    {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : ''}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        {/* Command Input Area */}
        <div className="p-8 bg-slate-950 border-t border-slate-900">
          <form onSubmit={handleSend} className="max-w-4xl mx-auto relative">
            <div className="absolute left-6 top-1/2 -translate-y-1/2 text-[#60B4FF] font-black">
              &gt;
            </div>
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Digite um comando ou dúvida operacional..."
              className="w-full bg-slate-900 border border-slate-800 rounded-2xl pl-12 pr-16 py-5 text-sm text-slate-200 focus:border-[#60B4FF] focus:ring-1 focus:ring-[#60B4FF]/20 outline-none transition-all placeholder:text-slate-700 font-mono"
              disabled={isLoading}
            />
            <button 
              type="submit"
              disabled={isLoading || !input.trim()}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-3 rounded-xl bg-[#60B4FF] text-slate-950 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:grayscale disabled:scale-100"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="mt-4 flex justify-center gap-6">
             <div className="flex items-center gap-2 text-[9px] text-slate-700 font-black uppercase tracking-widest">
               <ShieldAlert className="w-3 h-3" />
               Auditoria de Risco Ativa
             </div>
             <div className="flex items-center gap-2 text-[9px] text-slate-700 font-black uppercase tracking-widest">
               <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
               Terminal Link: Estabelecido
             </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default MentorPage;
