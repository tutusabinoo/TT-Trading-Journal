import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { 
  Check, 
  ShieldCheck, 
  Zap, 
  CreditCard as CardIcon, 
  QrCode, 
  ArrowLeft, 
  Lock, 
  Info,
  ChevronRight,
  Loader2,
  Copy,
  CheckCircle2
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const BENEFITS = [
  { title: "IA Mentor Exclusivo", desc: "Análise profunda de cada operação com nossa IA proprietária." },
  { title: "MFE / MAE Analytics", desc: "Entenda o risco e retorno máximo de suas estratégias." },
  { title: "Módulo Hodler", desc: "Gestão profissional para sua carteira de longo prazo." },
  { title: "Relatórios de Performance", desc: "Documentação automatizada de seu progresso operacional." },
  { title: "Biblioteca Educacional", desc: "Acesso total ao conteúdo premium de treinamento." }
];

export default function Checkout() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  
  const [isLoadingPayment, setIsLoadingPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'card'>('pix');
  const [pixData, setPixData] = useState<{ encodedImage: string; payload: string; amount: number } | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // Detecção de Plano
  const queryParams = new URLSearchParams(window.location.search);
  const planType = queryParams.get('plan') || 'individual';
  const planPrice = planType === 'mentor' ? 500 : 50;
  const planName = planType === 'mentor' ? 'TT Mentor' : 'TT Individual';

  const [guestInfo, setGuestInfo] = useState({ 
    name: user?.displayName || '', 
    email: user?.email || '', 
    cpfCnpj: '', 
    postalCode: '', 
    phone: '' 
  });

  const [cardData, setCardData] = useState({
    number: '',
    holderName: '',
    expiryMonth: '',
    expiryYear: '',
    cvv: ''
  });

  const handlePixPayment = async () => {
    if (!guestInfo.email || !guestInfo.cpfCnpj) {
      toast.error("Preencha seus dados de identificação.");
      return;
    }

    setIsLoadingPayment(true);
    try {
      const payload = { 
        email: guestInfo.email, 
        name: guestInfo.name,
        cpfCnpj: guestInfo.cpfCnpj,
        plan: planType
      };
      
      const response = await fetch('/api/v1/payments/create-pix', {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Falha ao gerar PIX');
      }
      
      const data = await response.json();
      setPixData(data);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsLoadingPayment(false);
    }
  };

  const handleCardPayment = async () => {
    if (!guestInfo.email || !guestInfo.cpfCnpj || !guestInfo.postalCode) {
      toast.error("Preencha todos os dados de faturamento.");
      return;
    }

    setIsLoadingPayment(true);
    try {
      const payload = {
        email: guestInfo.email,
        name: guestInfo.name,
        cpfCnpj: guestInfo.cpfCnpj,
        postalCode: guestInfo.postalCode,
        phone: guestInfo.phone,
        card: cardData,
        plan: planType
      };

      const response = await fetch('/api/v1/payments/create-card', {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Falha no cartão');
      }

      const data = await response.json();
      if (['CONFIRMED', 'RECEIVED', 'AUTHORIZED'].includes(data.status)) {
        setPaymentSuccess(true);
        toast.success("Assinatura confirmada!");
      } else {
        toast.info("Pagamento em análise.");
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsLoadingPayment(false);
    }
  };

  const copyToClipboard = () => {
    if (pixData?.payload) {
      navigator.clipboard.writeText(pixData.payload);
      setCopied(true);
      toast.success("Código PIX copiado!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (paymentSuccess) {
    return (
      <div className="min-h-screen bg-[#0e1117] flex items-center justify-center p-4">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-[#13171f] border border-emerald-500/20 p-12 rounded-3xl text-center max-w-md w-full shadow-2xl shadow-emerald-500/10"
        >
          <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center border border-emerald-500/20 mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          </div>
          <h1 className="text-3xl font-black text-white italic uppercase tracking-tighter mb-4">Acesso Liberado!</h1>
          <p className="text-slate-400 mb-8">
            Sua assinatura do {planName} foi ativada. Um email com as instruções de acesso foi enviado para <span className="text-white font-bold">{guestInfo.email}</span>.
          </p>
          <Button onClick={() => navigate('/dashboard')} variant="hero" className="w-full h-12">
            Entrar no Terminal
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0e1117] text-white flex flex-col md:flex-row overflow-hidden">
      {/* --- LADO ESQUERDO: RESUMO & TRUST --- */}
      <div className="w-full md:w-[45%] lg:w-[40%] bg-[#13171f] p-8 md:p-16 border-r border-white/5 relative overflow-y-auto">
        <div className="absolute top-0 left-0 w-full h-1/2 bg-emerald-500/5 blur-[120px] pointer-events-none" />
        
        <button 
          onClick={() => navigate('/planos')}
          className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors mb-12 text-sm font-bold uppercase tracking-widest"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar aos planos
        </button>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Zap className="w-6 h-6 text-black" />
            </div>
            <h2 className="text-2xl font-black italic uppercase tracking-tighter">{planName}</h2>
          </div>

          <div className="space-y-6 mb-12">
            {BENEFITS.map((b, i) => (
              <motion.div 
                key={i}
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ delay: i * 0.1 }}
                className="flex items-start gap-4"
              >
                <div className="mt-1 p-0.5 bg-emerald-500/10 rounded-full border border-emerald-500/20">
                  <Check className="w-3 h-3 text-emerald-400" />
                </div>
                <div>
                  <p className="font-bold text-sm text-white">{b.title}</p>
                  <p className="text-xs text-slate-500">{b.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="bg-[#0e1117] p-6 rounded-2xl border border-white/5 mb-12">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Total a pagar</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-black text-white italic tracking-tighter">R$ {planPrice}</span>
                  <span className="text-slate-500 font-bold">/mês</span>
                </div>
              </div>
              <div className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Plano Vitalício? Não.</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-white/5 rounded-xl border border-white/5">
              <ShieldCheck className="w-5 h-5 text-blue-500" />
              <div className="text-[10px] uppercase font-bold text-slate-400 leading-tight">
                Pagamento<br/><span className="text-white">100% Seguro</span>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-white/5 rounded-xl border border-white/5">
              <Info className="w-5 h-5 text-emerald-500" />
              <div className="text-[10px] uppercase font-bold text-slate-400 leading-tight">
                Garantia de<br/><span className="text-white">7 Dias</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- LADO DIREITO: CHECKOUT --- */}
      <div className="flex-1 p-8 md:p-16 flex items-center justify-center overflow-y-auto">
        <div className="max-w-xl w-full">
          <h2 className="text-2xl font-black italic uppercase tracking-tighter mb-8">Finalizar Assinatura</h2>

          <div className="space-y-8">
            {/* Step 1: Identification */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-[10px] font-bold text-emerald-400">1</div>
                <p className="text-xs font-black uppercase tracking-widest">Identificação</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-slate-500">Nome Completo</label>
                  <Input 
                    placeholder="Ex: João Silva" 
                    value={guestInfo.name}
                    onChange={(e) => setGuestInfo({...guestInfo, name: e.target.value})}
                    className="bg-white/5 border-white/10 h-12"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-slate-500">Email de Acesso</label>
                  <Input 
                    type="email" 
                    placeholder="voce@email.com" 
                    value={guestInfo.email}
                    onChange={(e) => setGuestInfo({...guestInfo, email: e.target.value})}
                    className="bg-white/5 border-white/10 h-12"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-slate-500">CPF / CNPJ</label>
                  <Input 
                    placeholder="000.000.000-00" 
                    value={guestInfo.cpfCnpj}
                    onChange={(e) => setGuestInfo({...guestInfo, cpfCnpj: e.target.value})}
                    className="bg-white/5 border-white/10 h-12"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold text-slate-500">CEP</label>
                  <Input 
                    placeholder="00000-000" 
                    value={guestInfo.postalCode}
                    onChange={(e) => setGuestInfo({...guestInfo, postalCode: e.target.value})}
                    className="bg-white/5 border-white/10 h-12"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Payment */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-[10px] font-bold text-emerald-400">2</div>
                <p className="text-xs font-black uppercase tracking-widest">Pagamento</p>
              </div>

              <Tabs defaultValue="pix" onValueChange={(v) => setPaymentMethod(v as any)} className="w-full">
                <TabsList className="grid w-full grid-cols-2 bg-white/5 border border-white/10 p-1 mb-8">
                  <TabsTrigger value="pix" className="data-[state=active]:bg-emerald-500 data-[state=active]:text-black font-bold uppercase text-[10px] tracking-widest transition-all duration-500 h-10">
                    <QrCode className="w-3 h-3 mr-2" /> PIX
                  </TabsTrigger>
                  <TabsTrigger value="card" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-bold uppercase text-[10px] tracking-widest transition-all duration-500 h-10">
                    <CardIcon className="w-3 h-3 mr-2" /> Cartão
                  </TabsTrigger>
                </TabsList>

                <AnimatePresence mode="wait">
                  <TabsContent value="pix" key="pix">
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col items-center space-y-6 py-4"
                    >
                      {pixData ? (
                        <div className="w-full space-y-6 text-center animate-in zoom-in duration-500">
                          <div className="p-4 bg-white rounded-2xl shadow-xl shadow-emerald-500/10 inline-block mx-auto">
                            <img 
                              src={`data:image/png;base64,${pixData.encodedImage}`} 
                              alt="QR Code PIX" 
                              className="w-48 h-48"
                            />
                          </div>
                          <div className="space-y-3">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Ou use o copia e cola</p>
                            <div className="flex gap-2">
                              <Input 
                                readOnly 
                                value={pixData.payload} 
                                className="bg-white/5 border-white/10 h-12 font-mono text-[10px]"
                              />
                              <Button 
                                onClick={copyToClipboard}
                                className={copied ? "bg-emerald-500 text-black h-12 px-6" : "bg-white/10 hover:bg-white/20 h-12 px-6"}
                              >
                                {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                              </Button>
                            </div>
                          </div>
                          <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl flex items-center gap-3 text-left">
                            <div className="p-2 bg-emerald-500/20 rounded-lg">
                              <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                            </div>
                            <p className="text-[10px] text-emerald-400 font-bold uppercase leading-relaxed">
                              Aguardando confirmação do pagamento...<br/>
                              <span className="opacity-60">O acesso será enviado para seu e-mail instantaneamente.</span>
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full text-center py-12">
                          <p className="text-slate-500 text-sm mb-6">Clique no botão abaixo para gerar seu código PIX único de assinatura.</p>
                          <Button 
                            onClick={handlePixPayment} 
                            disabled={isLoadingPayment}
                            variant="hero"
                            className="w-full h-14"
                          >
                            {isLoadingPayment ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Zap className="h-5 w-5 mr-2" />}
                            Gerar QR Code PIX
                          </Button>
                        </div>
                      )}
                    </motion.div>
                  </TabsContent>

                  <TabsContent value="card" key="card">
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-6"
                    >
                      <div className="grid grid-cols-1 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase font-bold text-slate-500">Número do Cartão</label>
                          <Input 
                            placeholder="0000 0000 0000 0000" 
                            value={cardData.number}
                            onChange={(e) => setCardData({...cardData, number: e.target.value})}
                            className="bg-white/5 border-white/10 h-12 font-mono text-lg"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase font-bold text-slate-500">Nome no Cartão</label>
                          <Input 
                            placeholder="JOAO S SILVA" 
                            value={cardData.holderName}
                            onChange={(e) => setCardData({...cardData, holderName: e.target.value.toUpperCase()})}
                            className="bg-white/5 border-white/10 h-12 uppercase"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <label className="text-[10px] uppercase font-bold text-slate-500">Mês</label>
                            <Input placeholder="MM" maxLength={2} value={cardData.expiryMonth} onChange={(e) => setCardData({...cardData, expiryMonth: e.target.value})} className="bg-white/5 border-white/10 h-12 text-center" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] uppercase font-bold text-slate-500">Ano</label>
                            <Input placeholder="AAAA" maxLength={4} value={cardData.expiryYear} onChange={(e) => setCardData({...cardData, expiryYear: e.target.value})} className="bg-white/5 border-white/10 h-12 text-center" />
                          </div>
                          <div className="space-y-2">
                            <label className="text-[10px] uppercase font-bold text-slate-500">CVV</label>
                            <Input placeholder="123" maxLength={4} value={cardData.cvv} onChange={(e) => setCardData({...cardData, cvv: e.target.value})} className="bg-white/5 border-white/10 h-12 text-center" />
                          </div>
                        </div>
                      </div>

                      <Button 
                        onClick={handleCardPayment} 
                        disabled={isLoadingPayment}
                        className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase italic tracking-widest shadow-xl shadow-blue-600/20"
                      >
                        {isLoadingPayment ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Lock className="h-5 w-5 mr-2" />}
                        Ativar {planName} Agora
                      </Button>
                      
                      <div className="flex items-center justify-center gap-4 py-4 opacity-30 grayscale">
                        <img src="https://vignette.wikia.nocookie.net/logopedia/images/e/e4/Visa_2021.svg" className="h-4" alt="Visa" />
                        <img src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" className="h-6" alt="Mastercard" />
                        <img src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg" className="h-4" alt="Paypal" />
                      </div>
                    </motion.div>
                  </TabsContent>
                </AnimatePresence>
              </Tabs>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
