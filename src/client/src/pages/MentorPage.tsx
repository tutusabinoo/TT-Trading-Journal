import React, { useState, useEffect, useRef, useContext } from 'react';
import { Terminal, Send, Trash2, Shield, CreditCard, Image as ImageIcon, X, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AuthContext } from '../contexts/AuthContext';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  image?: string;
}

const WELCOME_MESSAGE: Message = {
  role: 'assistant',
  content: "Olá, Trader. Sou o Mentor do TT Terminal. Estou com acesso às estatísticas da sua conta ativa. Você pode conversar comigo ou anexar um arquivo (.png, .jpg, .jfif, .pdf) para que eu o analise usando os conceitos de SMC!"
};

const MentorPage: React.FC = () => {
  const { token, user } = useContext(AuthContext) || {};
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [credits, setCredits] = useState<number>(0);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showClearModal, setShowClearModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (token && user) {
      fetchCredits();
      fetchHistory();
    }
  }, [token, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchCredits = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/v1/mentor/credits', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCredits(data.credits);
      }
    } catch (error) {
      console.error('Erro ao buscar créditos:', error);
    }
  };

  const fetchHistory = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/v1/mentor/history', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        const historyMessages = data.map((msg: any) => ({
          role: msg.role,
          content: msg.content
        }));
        setMessages([WELCOME_MESSAGE, ...historyMessages]);
      }
    } catch (error) {
      console.error('Erro ao buscar histórico:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if (!input.trim() && !selectedImage) return;

    const userMessage: Message = {
      role: 'user',
      content: input,
      image: selectedImage || undefined
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    const currentImage = selectedImage;
    setInput('');
    setSelectedImage(null);
    setIsLoading(true);

    setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

    try {
      const response = await fetch('/api/v1/mentor/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          message: currentInput,
          image_data: currentImage,
          history: messages.slice(-10)
        }),
      });

      if (!response.body) return;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';

      setIsLoading(false);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        accumulatedText += chunk;

        setMessages(prev => {
          const newMsgs = [...prev];
          newMsgs[newMsgs.length - 1].content = accumulatedText;
          return newMsgs;
        });
      }

      fetchCredits();
    } catch (error) {
      console.error('Erro no stream:', error);
      setIsLoading(false);
      setMessages(prev => {
        const newMsgs = [...prev];
        newMsgs[newMsgs.length - 1].content = 'Erro na comunicação com o Kernel do Mentor.';
        return newMsgs;
      });
    }
  };

  const clearHistory = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/v1/mentor/history', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setMessages([WELCOME_MESSAGE]);
        setShowClearModal(false);
      }
    } catch (error) {
      console.error('Erro ao limpar histórico:', error);
      alert('Erro ao limpar histórico no servidor.');
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] bg-slate-950 text-slate-300 font-sans overflow-hidden">
      {/* 1. HEADER (IA Mentor + Descrição + Créditos) */}
      <div className="flex-none flex items-center justify-between px-8 py-4 border-b border-slate-800 bg-slate-900 shadow-xl">
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
            <Terminal className="w-5 h-5 text-blue-500" />
            <h1 className="text-xl font-bold text-white tracking-tight uppercase italic leading-none">IA Mentor</h1>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 font-medium">
            Converse com uma Inteligência Artificial especializada e alimentada com o contexto dos seus trades.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-1.5 bg-slate-950 rounded-lg border border-slate-800 shadow-inner">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">Créditos:</span>
            <span className="text-sm font-black text-blue-400 tabular-nums">{credits}</span>
          </div>
          <button
            onClick={() => setShowClearModal(true)}
            className="p-2 hover:bg-slate-800 rounded-lg transition-all text-slate-500 hover:text-red-500 active:scale-95"
            title="Limpar Terminal"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 2. CHAT AREA */}
      <div className="flex-1 overflow-y-auto relative bg-slate-950/20 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        <div className="max-w-4xl mx-auto p-6 space-y-8">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl p-5 ${msg.role === 'user'
                ? 'bg-blue-600/10 border border-blue-500/20 text-white shadow-lg shadow-blue-500/5'
                : 'bg-slate-900/80 border border-slate-800 text-slate-200'
                }`}>
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-2 mb-3 text-blue-400 font-bold text-xs uppercase tracking-widest">
                    <Shield className="w-3 h-3" /> IA Mentor
                  </div>
                )}

                {msg.image && (
                  <img src={msg.image} alt="Trade" className="max-w-full rounded-lg mb-3 border border-slate-700 shadow-xl" />
                )}

                <div className="prose prose-invert prose-slate max-w-none prose-p:leading-relaxed prose-pre:bg-slate-950 prose-pre:border prose-pre:border-slate-800">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {msg.content}
                  </ReactMarkdown>
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex items-center gap-3">
                <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                <span className="text-sm font-medium text-slate-400 italic">IA Mentor analisando dados...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* 3. INPUT AREA */}
      <div className="flex-none p-6 bg-slate-950 border-t border-slate-900">
        <div className="max-w-4xl mx-auto">
          {selectedImage && (
            <div className="relative inline-block mb-3">
              <img src={selectedImage} alt="Preview" className="h-20 w-auto rounded-lg border border-blue-500/50 shadow-lg shadow-blue-500/20" />
              <button
                onClick={() => setSelectedImage(null)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg hover:bg-red-600 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          <div className="flex gap-3 bg-slate-900 p-2 rounded-2xl border border-slate-800 shadow-2xl focus-within:border-blue-500/50 transition-all">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-3 hover:bg-slate-800 rounded-xl transition-colors text-slate-500 hover:text-blue-400"
              title="Anexar Gráfico"
            >
              <ImageIcon className="w-6 h-6" />
            </button>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleImageSelect}
            />

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Digite sua dúvida técnica ou anexe um gráfico..."
              className="flex-1 bg-transparent border-none focus:ring-0 text-slate-200 placeholder-slate-600 px-2"
            />

            <button
              onClick={handleSend}
              disabled={isLoading || (!input.trim() && !selectedImage)}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 text-white p-3 rounded-xl transition-all shadow-lg shadow-blue-600/20 active:scale-95"
            >
              <Send className="w-6 h-6" />
            </button>
          </div>
          <p className="mt-3 text-[10px] text-center text-slate-600 uppercase tracking-widest font-medium">
            IA Mentor v2.0 • Baseado em ICT 2022 Mentorship
          </p>
        </div>
      </div>

      {/* Modal de Confirmação */}
      {showClearModal && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
                <Trash2 className="w-5 h-5 text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-white uppercase italic tracking-tight">Limpar Terminal?</h3>
            </div>
            <p className="text-sm text-slate-400 mb-6 leading-relaxed">
              Deseja remover todas as mensagens desta sessão? O seu progresso de aprendizado com o Mentor não será afetado.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowClearModal(false)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs uppercase tracking-widest hover:bg-slate-700 transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={clearHistory}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold text-xs uppercase tracking-widest hover:bg-red-500 transition-all shadow-lg shadow-red-600/20"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MentorPage;
