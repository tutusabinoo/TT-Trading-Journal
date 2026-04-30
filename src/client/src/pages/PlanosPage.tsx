import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { Check, MessageCircle, Users, User, Handshake, ArrowRight, Sparkles } from "lucide-react";

const WHATSAPP_NUMBER = "5511999999999"; // ajuste conforme necessário
const waLink = (msg: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

export default function PlanosPage() {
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
            Escolha o plano ideal e <span className="text-gradient">fale com nosso time</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            A contratação é feita diretamente com nossa equipe. Selecione o plano, envie mensagem
            no WhatsApp ou preencha o formulário — entramos em contato rapidamente.
          </p>
        </section>

        <section className="max-w-7xl mx-auto px-6 grid md:grid-cols-3 gap-6 mb-20">
          <PlanCard
            icon={<User className="h-6 w-6" />}
            tag="Trader Individual"
            title="Para o trader que quer disciplina e evolução"
            highlight
            features={[
              "Diário operacional de alta precisão",
              "IA Mentor com SMC/ICT, Wyckoff, Elliot e Gestão de Risco",
              "Sistema de controle de disciplina integrado",
              "Acesso completo à Biblioteca para Estudos",
              "Métricas e análises comportamentais",
            ]}
            ctaLabel="Quero contratar"
            waMessage="Olá! Tenho interesse no plano Trader Individual do TT Trading Terminal."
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
}: {
  icon: React.ReactNode;
  tag: string;
  title: string;
  features: string[];
  ctaLabel: string;
  waMessage: string;
  priceLabel?: string;
  highlight?: boolean;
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
      <a href={waLink(waMessage)} target="_blank" rel="noopener noreferrer">
        <Button variant={highlight ? "hero" : "glass"} size="lg" className="w-full">
          <MessageCircle className="h-4 w-4" />
          {ctaLabel}
        </Button>
      </a>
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
