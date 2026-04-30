import { Users, Share2, Eye } from "lucide-react";

export function MentorshipSection() {
  return (
    <section id="mentoria" className="py-28 relative">
      <div className="max-w-7xl mx-auto px-6">
        <div className="rounded-3xl bg-gradient-card border border-border p-10 md:p-16 relative overflow-hidden shadow-elegant">
          <div className="absolute -top-32 -left-32 w-96 h-96 bg-gold/10 blur-3xl rounded-full" />
          <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-primary/10 blur-3xl rounded-full" />

          <div className="relative grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <p className="text-sm uppercase tracking-[0.2em] text-gold">Multi-User · Admin</p>
              <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight leading-tight">
                Plataforma <span className="text-gradient">white label</span> para mentores
              </h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                Acompanhe estatísticas dos alunos, distribua trades reais como material didático e investigue métricas individualmente — diretamente na fonte.
              </p>
            </div>

            <div className="space-y-4">
              <MentorshipFeature
                icon={<Users />}
                title="Hierarquia Multi-Tenant"
                desc="Um administrador orienta vários traders ativamente, com organização total."
              />
              <MentorshipFeature
                icon={<Share2 />}
                title="Histórico didático compartilhado"
                desc="Distribua trades reais, setups e análises com fins instrucionais."
              />
              <MentorshipFeature
                icon={<Eye />}
                title="Acesso ao dashboard individual"
                desc="Transite pela conta de cada aluno: investigue gargalos, corrija desvios na fonte."
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MentorshipFeature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="flex gap-4 p-5 rounded-xl bg-background/40 border border-border/50 backdrop-blur-sm hover:border-gold/40 transition-smooth">
      <div className="h-11 w-11 rounded-lg bg-gold/10 text-gold flex items-center justify-center shrink-0 [&_svg]:h-5 [&_svg]:w-5">
        {icon}
      </div>
      <div>
        <h4 className="font-semibold mb-1">{title}</h4>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
