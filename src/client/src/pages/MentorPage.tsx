import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { Bot, Send, User, Sparkles, Loader2, MessageSquare } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const MentorPage = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Olá! Sou seu Mentor IA. Posso te ajudar com dúvidas técnicas sobre a metodologia ICT 2022, análise de trades passados ou disciplina emocional. Como posso ajudar hoje?',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const token = await user?.getIdToken();
      const response = await axios.post('http://localhost:8000/api/v1/mentor/chat', {
        question: input,
        trade_id: "general"
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: response.data.message,
          timestamp: new Date()
        }]);
      }
    } catch (error: any) {
      console.error("Erro no chat:", error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `⚠️ Desculpe, tive um erro ao processar: ${error.response?.data?.detail || "Erro de conexão."}`,
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 h-[calc(100vh-120px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 rounded-2xl border border-emerald-500/20">
            <Bot className="w-8 h-8 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white italic tracking-tighter uppercase leading-none">Mentor de Trading IA</h1>
            <p className="text-gray-500 font-medium mt-1">Baseado nos conceitos ICT 2022 e seu histórico operacional.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl border border-white/5">
          <Sparkles className="w-4 h-4 text-yellow-400" />
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Modelo Gemini 2.0 Flash</span>
        </div>
      </div>

      {/* Chat Container */}
      <div className="flex-1 bg-[#0e1117] border border-white/5 rounded-3xl overflow-hidden flex flex-col relative group">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
          {messages.map((msg, index) => (
            <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex gap-3 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-1 ${
                  msg.role === 'user' ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-blue-500/10 border border-blue-500/20'
                }`}>
                  {msg.role === 'user' ? <User className="w-4 h-4 text-emerald-400" /> : <Bot className="w-4 h-4 text-blue-400" />}
                </div>
                <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user' 
                    ? 'bg-emerald-400/10 text-emerald-50 border border-emerald-400/10 rounded-tr-none' 
                    : 'bg-white/5 text-gray-300 border border-white/10 rounded-tl-none glass-card'
                }`}>
                  {msg.content}
                  <div className={`text-[10px] mt-2 opacity-30 font-bold uppercase ${msg.role === 'user' ? 'text-right' : ''}`}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                  <Loader2 className="w-4 h-4 text-gray-500 animate-spin" />
                </div>
                <div className="bg-white/5 p-4 rounded-2xl border border-white/10 italic text-gray-600 text-sm">
                  O Mentor está analisando seu contexto...
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-6 bg-black/20 border-t border-white/5">
          <form onSubmit={handleSend} className="relative">
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte sobre FVG, Liquidez, CHoCH ou sua performance..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 pr-16 text-white focus:border-emerald-500 outline-none transition-all placeholder:text-gray-700 font-medium"
              disabled={isLoading}
            />
            <button 
              type="submit"
              disabled={isLoading || !input.trim()}
              className="absolute right-2 top-2 p-3 rounded-xl bg-gradient-premium text-dark shadow-lg shadow-emerald-500/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100 disabled:shadow-none"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
          <div className="mt-3 flex items-center gap-2 px-1">
             <MessageSquare className="w-3 h-3 text-gray-600" />
             <span className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">Pressione ENTER para enviar</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MentorPage;
