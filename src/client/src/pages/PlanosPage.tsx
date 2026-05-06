import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { Check, MessageCircle, Users, User, Handshake, ArrowRight, Sparkles, Loader2, Copy, CheckCircle2, QrCode } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const WHATSAPP_NUMBER = "5591989321598"; // ajuste conforme necessário
const waLink = (msg: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

export default function PlanosPage() {
  const { token, user } = useAuth();
  const [showPixModal, setShowPixModal] = useState(false);
  const [pixData, setPixData] = useState<{ encodedImage: string; payload: string; amount: number } | null>(null);
  const [isLoadingPayment, setIsLoadingPayment] = useState(false);
  const [copied, setCopied] = useState(false);
  const [guestInfo, setGuestInfo] = useState({ name: '', email: '', cpfCnpj: '' });
  const [showIdStep, setShowIdStep] = useState(false);

  const handleSubscribe = async () => {
    console.log('Botão Assinar Agora (PIX) clicado!');
    console.log('Status Auth -> User:', user ? user.email : 'Nenhum', '| Token:', token ? 'OK' : 'AUSENTE');
    
    // Se não estiver logado e ainda não preencheu os dados de visitante
    if (!token && !showIdStep && !pixData) {
      console.log('Usuário não logado. Solicitando identificação rápida.');
      setShowIdStep(true);
      setShowPixModal(true);
      return;
    }

    setIsLoadingPayment(true);
    try {
      const payload = !token ? { 
        email: guestInfo.email, 
        name: guestInfo.name,
        cpfCnpj: guestInfo.cpfCnpj 
      } : {};
      
      const response = await fetch('/api/v1/payments/create-pix', {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        body: !token ? JSON.stringify(payload) : undefined
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Falha ao gerar pagamento');
      }
      
      const data = await response.json();
      setPixData(data);
      setShowIdStep(false);
      setShowPixModal(true);
    } catch (error: any) {
      console.error("Erro capturado na função handleSubscribe:", error);
      toast.error(`Erro ao gerar pagamento PIX: ${error.message || 'Tente novamente.'}`);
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

  return (
    <div className="min-h-screen bg-background text-foreground landing-page-root">
      <Navbar />
      <main className="pt-28 pb-20">
        <section className="max-w-7xl mx-auto px-6 text-center space-y-6 mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/5 text-sm text-primary backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Planos &amp; Contratação</span>
          </div>
          <h1 className="font-display text-4xl md:text-6xl font-bold tracking-tight">
            Escolha o plano ideal e <span className="text-gradient">evolua sua técnica</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Acesso imediato ao Plano Pro via PIX. Para mentores e parcerias, fale diretamente com nossa equipe.
          </p>
        </section>

        <section className="max-w-7xl mx-auto px-6 grid md:grid-cols-3 gap-6 mb-20">
          <PlanCard
            icon={<User className="h-6 w-6" />}
            tag="Trader Individual"
            title="Para o trader que quer disciplina e evolução"
            highlight
            priceLabel="R$ 97,00 /mês"
            features={[
              "Diário operacional de alta precisão",
              "IA Mentor com SMC/ICT, Wyckoff, Elliot e Gestão de Risco",
              "Sistema de controle de disciplina integrado",
              "Acesso completo à Biblioteca para Estudos",
              "Métricas e análises comportamentais",
            ]}
            ctaLabel="Assinar Agora (PIX)"
            onSubscribe={handleSubscribe}
            isLoading={isLoadingPayment}
          />

          <PlanCard
            icon={<Users className="h-6 w-6" />}
            tag="Mentor de Traders"
            title="Para mentores que querem escalar sua comunidade"
            highlight
            features={[
              "Sistema White Label para sua comunidade",
              "Mentoria integrada à Biblioteca de Estudos",
              "IA Mentor treinada com sua metodologia",
              "Acesso direto ao dashboard de cada aluno",
              "Compartilhamento de trades e setups didáticos",
            ]}
            ctaLabel="Quero contratar"
            waMessage="Olá! Sou mentor e tenho interesse no plano Mentor de Traders do TT Trading Terminal."
          />

          <PlanCard
            icon={<Handshake className="h-6 w-6" />}
            tag="Cooparticipativo"
            title="Modelo flexível para mentor + comunidade"
            highlight
            features={[
              "Mentor contrata e disponibiliza ao grupo",
              "Valor adicional definido pelo mentor",
              "Sem preço fixo — condições sob consulta",
              "Ideal para comunidades de qualquer tamanho",
              "Atendimento consultivo personalizado",
            ]}
            priceLabel="Sob consulta"
            ctaLabel="Quero contratar"
            waMessage="Olá! Tenho interesse no plano Cooparticipativo do TT Trading Terminal e gostaria de mais informações."
          />
        </section>

        <section className="max-w-3xl mx-auto px-6">
          <div className="rounded-3xl bg-gradient-card border border-primary/30 p-8 md:p-12 shadow-glow">
            <div className="text-center space-y-3 mb-8">
              <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
                Prefere que <span className="text-gradient">a gente te ligue</span>?
              </h2>
              <p className="text-muted-foreground">
                Deixe seus dados — nossa equipe de contratação entra em contato.
              </p>
            </div>
            <ContactForm />
          </div>
        </section>

        <Dialog open={showPixModal} onOpenChange={setShowPixModal}>
          <DialogContent className="sm:max-w-md bg-[#0e1117] border-primary/20 text-white">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-bold uppercase italic italic tracking-tight">
                <QrCode className="text-primary h-5 w-5" /> 
                {showIdStep ? "Identificação para Acesso" : "Pagamento PIX"}
              </DialogTitle>
              <DialogDescription className="text-gray-400">
                {showIdStep 
                  ? "Informe onde você quer receber seu acesso Premium após o pagamento." 
                  : "Escaneie o QR Code ou copie o código para finalizar sua assinatura Pro."}
              </DialogDescription>
            </DialogHeader>
            
            <div className="flex flex-col items-center justify-center p-6 space-y-6">
              {showIdStep ? (
                <div className="w-full space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold text-gray-500">Seu Nome</label>
                    <Input 
                      placeholder="Ex: João Silva" 
                      value={guestInfo.name}
                      onChange={(e) => setGuestInfo({...guestInfo, name: e.target.value})}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold text-gray-500">Email (Para liberar o acesso)</label>
                    <Input 
                      type="email" 
                      placeholder="voce@email.com" 
                      value={guestInfo.email}
                      onChange={(e) => setGuestInfo({...guestInfo, email: e.target.value})}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold text-gray-500">CPF ou CNPJ (Exigido pelo Asaas)</label>
                    <Input 
                      placeholder="000.000.000-00" 
                      value={guestInfo.cpfCnpj}
                      onChange={(e) => setGuestInfo({...guestInfo, cpfCnpj: e.target.value})}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                  <Button 
                    onClick={handleSubscribe} 
                    className="w-full" 
                    variant="hero"
                    disabled={isLoadingPayment || !guestInfo.email || !guestInfo.cpfCnpj}
                  >
                    {isLoadingPayment ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ArrowRight className="h-4 w-4 mr-2" />}
                    Gerar PIX de Assinatura
                  </Button>
                </div>
              ) : pixData && (
                <>
                  <div className="p-4 bg-white rounded-2xl shadow-xl shadow-primary/10">
                    <img 
                      src={`data:image/png;base64,${pixData.encodedImage}`} 
                      alt="QR Code PIX" 
                      className="w-48 h-48"
                    />
                  </div>
                  
                  <div className="w-full space-y-4">
                    <div className="flex justify-between items-center text-sm font-bold uppercase tracking-widest text-gray-400 border-b border-white/5 pb-2">
                      <span>Valor:</span>
                      <span className="text-primary text-lg">R$ {pixData.amount.toFixed(2)}</span>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-[10px] uppercase font-black text-gray-500 tracking-widest text-center">Código Copia e Cola</p>
                      <div className="p-3 bg-white/5 border border-white/10 rounded-xl break-all text-[10px] font-mono text-gray-300 relative group">
                        {pixData.payload}
                      </div>
                    </div>
                    
                    <Button 
                      onClick={copyToClipboard}
                      variant="hero" 
                      className="w-full gap-2 h-12"
                    >
                      {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copied ? "Copiado!" : "Copiar Código Pix"}
                    </Button>
                  </div>
                  
                  <p className="text-[9px] text-gray-500 text-center uppercase font-bold tracking-[0.2em] animate-pulse">
                    Aguardando confirmação do pagamento...
                  </p>
                </>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </main>
      <Footer />
    </div>
  );
}

function PlanCard({
  icon,
  tag,
  title,
  features,
  ctaLabel,
  waMessage,
  priceLabel,
  highlight,
  onSubscribe,
  isLoading,
}: {
  icon: React.ReactNode;
  tag: string;
  title: string;
  features: string[];
  ctaLabel: string;
  waMessage?: string;
  priceLabel?: string;
  highlight?: boolean;
  onSubscribe?: () => void;
  isLoading?: boolean;
}) {
  return (
    <div
      className={`relative rounded-2xl border p-8 flex flex-col bg-gradient-card transition-smooth ${highlight
        ? "border-primary/40 shadow-glow hover:scale-[1.02]"
        : "border-border/60 hover:border-primary/30"
        }`}
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="h-11 w-11 rounded-lg bg-gradient-primary flex items-center justify-center text-primary-foreground shadow-glow">
          {icon}
        </div>
        <span className="text-xs uppercase tracking-wider text-primary font-semibold">{tag}</span>
      </div>
      <h3 className="font-display text-xl font-bold mb-3 leading-tight">{title}</h3>
      {priceLabel && (
        <div className="text-2xl font-display font-bold text-gradient mb-3">{priceLabel}</div>
      )}
      <ul className="space-y-3 mb-8 flex-1">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
            <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      {onSubscribe ? (
        <Button 
          variant={highlight ? "hero" : "glass"} 
          size="lg" 
          className="w-full gap-2"
          onClick={() => {
            console.log('Clique detectado no componente Button do PlanCard');
            onSubscribe();
          }}
          disabled={isLoading}
        >
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {ctaLabel}
        </Button>
      ) : (
        <a href={waLink(waMessage || "")} target="_blank" rel="noopener noreferrer">
          <Button variant={highlight ? "hero" : "glass"} size="lg" className="w-full">
            <MessageCircle className="h-4 w-4" />
            {ctaLabel}
          </Button>
        </a>
      )}
    </div>
  );
}

function ContactForm() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim().slice(0, 100);
    const email = form.email.trim().slice(0, 200);
    const phone = form.phone.trim().slice(0, 30);
    if (!name || !email || !phone) return;
    const msg = `Olá! Quero saber mais sobre os planos do TT Trading Terminal.\n\nNome: ${name}\nEmail: ${email}\nTelefone: ${phone}`;
    window.open(waLink(msg), "_blank", "noopener,noreferrer");
    setSent(true);
  };

  if (sent) {
    return (
      <div className="text-center py-8 space-y-3">
        <div className="text-2xl font-display font-bold text-gradient">Recebido!</div>
        <p className="text-muted-foreground">
          Nossa equipe entrará em contato em breve. Caso o WhatsApp não tenha aberto,{" "}
          <a
            href={waLink("Olá! Quero saber mais sobre os planos.")}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            clique aqui
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-sm text-muted-foreground mb-1.5 block">Nome</label>
        <Input
          required
          maxLength={100}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Seu nome completo"
        />
      </div>
      <div>
        <label className="text-sm text-muted-foreground mb-1.5 block">Email</label>
        <Input
          required
          type="email"
          maxLength={200}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="voce@email.com"
        />
      </div>
      <div>
        <label className="text-sm text-muted-foreground mb-1.5 block">Telefone / WhatsApp</label>
        <Input
          required
          type="tel"
          maxLength={30}
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          placeholder="(11) 99999-9999"
        />
      </div>
      <Button type="submit" variant="hero" size="lg" className="w-full">
        Quero ser contatado
        <ArrowRight className="h-4 w-4" />
      </Button>
      <p className="text-xs text-muted-foreground text-center">
        Ao enviar, abriremos o WhatsApp com seus dados pré-preenchidos.
      </p>
    </form>
  );
}
