import {
  Layers, ListChecks, ShieldAlert, BookOpen,
  Target, Scale, LineChart, Zap,
} from "lucide-react";

const traderFeatures = [
  { icon: Layers, title: "Múltiplas contas", desc: "Alternância dinâmica entre carteiras (Prop Firm, Pessoal e mais)." },
  { icon: ListChecks, title: "Checklist de probabilidade", desc: "Confluência das regras por estratégia, validador unificado ao diário." },
  { icon: ShieldAlert, title: "Ações corretivas", desc: "Sistema disciplinar inteligente com travas e penalidades obrigatórias." },
  { icon: BookOpen, title: "Biblioteca de conteúdos", desc: "Repositório com resumos, imagens e textos de todas as aulas." },
];

const hodlerFeatures = [
  { icon: Target, title: "Carteira ideal", desc: "Defina metas percentuais customizadas ativo por ativo." },
  { icon: Scale, title: "Rebalanceamento", desc: "Compara exposição atual vs. meta — sabe exatamente o que comprar/vender." },
  { icon: LineChart, title: "Evolução patrimonial", desc: "Gráfico histórico com zoom dinâmico e capital acumulado." },
  { icon: Zap, title: "Preços em tempo real", desc: "Integração via API — patrimônio líquido flutuante refletido instantaneamente." },
];

export function FeaturesGrid() {
  return (
    <section className="py-28">
      <div className="max-w-7xl mx-auto px-6 space-y-20">
        <FeatureBlock
          tag="Módulo Trader · Principal"
          title="O centro nervoso da execução"
          features={traderFeatures}
          variant="primary"
        />
        <div id="hodler-details">
          <FeatureBlock
            tag="Módulo Hodler · Complemento"
            title="Visão patrimonial para quem também acumula"
            features={hodlerFeatures}
            variant="muted"
          />
        </div>
      </div>
    </section>
  );
}

function FeatureBlock({
  tag, title, features, variant = "primary",
}: {
  tag: string;
  title: string;
  features: { icon: React.ComponentType<{ className?: string }>; title: string; desc: string }[];
  variant?: "primary" | "muted";
}) {
  const isMuted = variant === "muted";
  return (
    <div className={isMuted ? "opacity-90" : ""}>
      <div className="mb-10">
        <p className={`text-sm uppercase tracking-[0.2em] mb-3 ${isMuted ? "text-muted-foreground" : "text-primary font-semibold"}`}>
          {tag}
        </p>
        <h3 className={`font-display font-bold tracking-tight ${isMuted ? "text-2xl md:text-3xl" : "text-3xl md:text-4xl"}`}>
          {title}
        </h3>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <div
              key={f.title}
              className={`group p-6 rounded-xl bg-gradient-card border transition-smooth shadow-card ${
                isMuted
                  ? "border-border/50 hover:border-border"
                  : "border-primary/30 hover:border-primary hover:shadow-glow"
              }`}
            >
              <div
                className={`h-11 w-11 rounded-lg flex items-center justify-center mb-4 transition-smooth ${
                  isMuted
                    ? "bg-muted text-muted-foreground"
                    : "bg-primary/15 text-primary group-hover:bg-gradient-primary group-hover:text-primary-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h4 className="font-display font-semibold text-lg mb-2">{f.title}</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
