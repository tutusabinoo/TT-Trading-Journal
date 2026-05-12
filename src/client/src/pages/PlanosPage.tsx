import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { Check, MessageCircle, Users, User, Handshake, ArrowRight, Sparkles } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useNavigate } from "react-router-dom";

const WHATSAPP_NUMBER = "5591989321598"; // ajuste conforme necessário
const waLink = (msg: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

export default function PlanosPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleSubscribe = async () => {
    navigate('/checkout');
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container-page py-20">
        {/* Header Section */}
        <div className="text-center mb-16 max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h1 className="font-display text-4xl md:text-5xl font-bold mb-6 text-gradient">
            Escolha seu Nível de Operação
          </h1>
          <p className="text-muted-foreground text-lg">
            Do iniciante ao profissional, temos as ferramentas que você precisa para dominar o mercado financeiro.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-24">
          {/* Plano Individual */}
          <PlanCard
            icon={<User />}
            tag="Individual"
            title="TT Individual"
            highlight
            priceLabel="R$ 50 / mês"
            features={[
              "Diário de Trades Completo",
              "MFE / MAE Analytics",
              "IA Mentor Ilimitado",
              "Módulo Hodler Básico",
              "Exportação de Dados",
            ]}
            ctaLabel="Assinar TT Individual"
            onSubscribe={() => navigate('/checkout?plan=individual')}
          />

          {/* Plano Mentor */}
          <PlanCard
            icon={<Sparkles />}
            tag="Mais Popular"
            title="TT Mentor"
            highlight
            priceLabel="R$ 500 / mês"
            features={[
              "Tudo do Individual",
              "Gestão de Alunos Ilimitada",
              "Link de Referência / Afiliados",
              "Acompanhamento em Tempo Real",
              "Área de Membros Própria",
              "Suporte Estratégico VIP",
            ]}
            ctaLabel="Assinar TT Mentor"
            onSubscribe={() => navigate('/checkout?plan=mentor')}
          />

          {/* Plano Whitelabel */}
          <PlanCard
            icon={<Handshake />}
            tag="Institucional"
            title="TT Whitelabel"
            priceLabel="Sob Consulta"
            features={[
              "Fork Personalizado (Sua Logo)",
              "Biblioteca Própria",
              "IA com seu Método",
              "Domínio Customizado",
              "Infraestrutura Dedicada",
              "Treinamento de Equipe",
            ]}
            ctaLabel="Falar com Especialista"
            waMessage="Olá, tenho interesse no Plano Whitelabel do TT Trading Journal."
          />
        </div>

        {/* Social Proof / Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-16 border-y border-border/40">
          <div className="text-center">
            <div className="text-3xl font-display font-bold text-primary mb-1">2.000+</div>
            <div className="text-sm text-muted-foreground uppercase tracking-widest">Traders Ativos</div>
          </div>
          <div className="text-center border-x border-border/40">
            <div className="text-3xl font-display font-bold text-primary mb-1">R$ 50M+</div>
            <div className="text-sm text-muted-foreground uppercase tracking-widest">Volume Analisado</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-display font-bold text-primary mb-1">98%</div>
            <div className="text-sm text-muted-foreground uppercase tracking-widest">Satisfação</div>
          </div>
        </div>

        {/* Custom Section */}
        <div className="mt-24 bg-gradient-card rounded-3xl p-12 md:p-16 border border-border/60 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-3xl rounded-full -mr-32 -mt-32 group-hover:bg-primary/20 transition-smooth" />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
            <div>
              <h2 className="font-display text-3xl md:text-4xl font-bold mb-6">
                Precisa de uma solução corporativa?
              </h2>
              <p className="text-muted-foreground text-lg mb-8">
                Desenvolvemos ferramentas personalizadas para corretoras, mesas proprietárias e fundos de investimento.
              </p>
              <div className="space-y-4">
                {[
                  "Integração via API",
                  "Métricas customizadas",
                  "Gestão de múltiplos traders",
                  "Infraestrutura dedicada",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center">
                      <Check className="h-3 w-3 text-primary" />
                    </div>
                    <span className="font-semibold text-sm">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-background/40 backdrop-blur-xl p-8 rounded-2xl border border-border/40">
              <ContactForm />
            </div>
          </div>
        </div>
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
          onClick={onSubscribe}
          disabled={isLoading}
        >
          {isLoading ? <span className="animate-spin mr-2">◌</span> : <Sparkles className="h-4 w-4" />}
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
