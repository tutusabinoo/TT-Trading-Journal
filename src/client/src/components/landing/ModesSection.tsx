import { Activity, Brain, Wallet, ArrowRight } from "lucide-react";

export function ModesSection() {
  return (
    <section className="py-28 relative">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm uppercase tracking-[0.2em] text-primary mb-4">Os dois pilares do ecossistema</p>
          <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
            Foco absoluto em <span className="text-gradient">Trader e IA Mentor</span>
          </h2>
          <p className="text-muted-foreground mt-5">
            O coração da plataforma é a execução disciplinada e o tutor inteligente. Tudo o mais é complemento.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <FlagshipCard
            id="trader"
            icon={<Activity className="h-7 w-7" />}
            tag="Pilar 01 · Modo Trader"
            title="Diário operacional de alta precisão"
            description="Gestão de risco absoluta, acompanhamento diário das execuções, análise probabilística dos setups e diário de aprendizados — tudo conectado em tempo real."
            bullets={[
              "Gestão de múltiplas contas (Prop Firm, Pessoal)",
              "Checklist de probabilidade por estratégia",
              "Sistema de penalidades e travas operacionais",
              "Dashboard com estatísticas de evolução",
            ]}
            accent="primary"
          />
          <FlagshipCard
            id="ia"
            icon={<Brain className="h-7 w-7" />}
            tag="Pilar 02 · IA Mentor"
            title="Tutor treinado na metodologia do seu mentor"
            description="RAG vetorial que consome aulas, transcrições e setups e responde com fidelidade ao método ensinado — citando fonte exata."
            bullets={[
              "Sincronização ativa com novas mentorias",
              "Citações precisas (episódio, seção, página)",
              "Multi-mentoria unificada em um só cérebro",
              "Suporte 24/7 personalizado por aluno",
            ]}
            accent="gold"
          />
        </div>

        {/* Hodler — complemento */}
        <div id="hodler" className="mt-10">
          <div className="relative rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Complemento · Modo Hodler</span>
                <h4 className="font-display text-lg md:text-xl font-semibold mt-1">
                  Patrimônio de longo prazo, integrado ao mesmo terminal
                </h4>
              </div>
            </div>
            <p className="text-sm text-muted-foreground md:flex-1">
              Carteira ideal, rebalanceamento dinâmico e preços em tempo real — para quem também acumula. Disponível como módulo extra dentro da mesma conta.
            </p>
            <a href="#hodler-details" className="inline-flex items-center gap-1 text-sm text-primary hover:text-primary-glow transition-smooth shrink-0">
              Saiba mais <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function FlagshipCard({
  id, icon, tag, title, description, bullets, accent,
}: {
  id: string;
  icon: React.ReactNode;
  tag: string;
  title: string;
  description: string;
  bullets: string[];
  accent: "primary" | "gold";
}) {
  const isGold = accent === "gold";
  return (
    <div
      id={id}
      className={`group relative rounded-2xl bg-gradient-card p-8 md:p-10 shadow-elegant hover:shadow-glow transition-smooth overflow-hidden border-2 ${
        isGold ? "border-gold/40" : "border-primary/40"
      }`}
    >
      <div
        className={`absolute -top-24 -right-24 w-72 h-72 blur-3xl rounded-full opacity-40 group-hover:opacity-70 transition-smooth ${
          isGold ? "bg-gold/30" : "bg-primary/30"
        }`}
      />
      <div className="relative space-y-5">
        <div className="flex items-center gap-3">
          <div
            className={`h-14 w-14 rounded-xl flex items-center justify-center shadow-glow ${
              isGold ? "bg-gradient-gold text-accent-foreground" : "bg-gradient-primary text-primary-foreground"
            }`}
          >
            {icon}
          </div>
          <span className={`text-xs uppercase tracking-[0.2em] font-semibold ${isGold ? "text-gold" : "text-primary"}`}>
            {tag}
          </span>
        </div>
        <h3 className="font-display text-2xl md:text-3xl font-bold leading-tight">{title}</h3>
        <p className="text-muted-foreground leading-relaxed">{description}</p>
        <ul className="space-y-2.5 pt-3">
          {bullets.map((b) => (
            <li key={b} className="flex items-start gap-3 text-sm">
              <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${isGold ? "bg-gold" : "bg-primary"}`} />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
