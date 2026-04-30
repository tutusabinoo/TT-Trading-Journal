import { Brain, Quote, RefreshCw, Library } from "lucide-react";
import aiImage from "@/assets/landing/ai-mentor.jpg";

export function AISection() {
  return (
    <section id="ia" className="py-28 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-hero opacity-50 pointer-events-none" />
      <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center relative">
        <div className="relative">
          <div className="absolute -inset-10 bg-primary/20 blur-3xl rounded-full animate-pulse-glow" />
          <img
            src={aiImage}
            alt="Cérebro de IA visualizado como rede neural com nós conectados"
            width={1024}
            height={1024}
            loading="lazy"
            className="relative rounded-3xl border border-border shadow-elegant"
          />
        </div>

        <div className="space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold/30 bg-gold/5 text-sm text-gold">
            <Brain className="h-3.5 w-3.5" />
            <span>IA Mentor · RAG Architecture</span>
          </div>
          <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight leading-tight">
            Um tutor que <span className="text-gradient">domina o método</span> do seu mentor
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            O IA Mentor consome arquivos de conhecimento (SMC, ICT, transcrições de aulas) e os transforma em uma biblioteca vetorial semântica. Respostas estritamente fiéis à metodologia ensinada.
          </p>

          <div className="space-y-4">
            <Feature icon={<RefreshCw className="h-5 w-5" />} title="Sincronização ativa" desc="Adicione uma nova mentoria e o cérebro da IA é re-indexado instantaneamente." />
            <Feature icon={<Quote className="h-5 w-5" />} title="Citações de precisão" desc='Cada resposta cita exatamente qual "Episódio" ou "Seção" foi consultado.' />
            <Feature icon={<Library className="h-5 w-5" />} title="Multi-mentoria" desc="Suporte a múltiplos arquivos de conhecimento unificados em um só cérebro." />
          </div>
        </div>
      </div>
    </section>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex gap-4 p-4 rounded-xl bg-card/50 border border-border/50 hover:border-primary/40 transition-smooth backdrop-blur-sm">
      <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <h4 className="font-semibold mb-1">{title}</h4>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
