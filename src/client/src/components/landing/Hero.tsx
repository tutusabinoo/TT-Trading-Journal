import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import heroImage from "@/assets/landing/hero-trading.jpg";

export function Hero() {
  return (
    <section id="top" className="relative min-h-screen flex items-center pt-24 pb-16 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-hero pointer-events-none" />
      <div className="absolute inset-0 opacity-40 brightness-[0.2] contrast-[0.9] grayscale-[0.2]">
        <img
          src={heroImage}
          alt="Trading dashboard com gráficos de candlesticks e dados financeiros"
          width={1920}
          height={1080}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-slate-950/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
      </div>

      <div className="relative max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/5 text-sm text-primary backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ecossistema completo para Traders e Hodlers</span>
          </div>

          <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight">
            O terminal definitivo para <span className="text-gradient">dominar o mercado</span>.
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl leading-relaxed">
            Diário operacional de alta precisão, gestão patrimonial inteligente e um <strong className="text-foreground font-semibold">IA Mentor</strong> treinado na metodologia do seu mentor. Tudo em uma única plataforma.
          </p>

          <div className="flex flex-wrap gap-4">
            <Link to="/planos">
              <Button variant="hero" size="xl" className="shadow-glow shadow-primary/20">
                Quero ter acesso
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link to="/sobre">
              <Button variant="glass" size="xl">
                Entenda o TT Terminal
              </Button>
            </Link>
          </div>

          <div className="flex flex-wrap gap-8 pt-6 border-t border-border/50">
            <Stat value="2" label="Modos integrados" />
            <Stat value="∞" label="Mentorias na IA" />
            <Stat value="100%" label="Disciplina aplicada" />
          </div>
        </div>

        <div className="lg:col-span-5 hidden lg:block">
          <div className="relative animate-float">
            <div className="absolute -inset-8 bg-gradient-primary opacity-20 blur-3xl rounded-full" />
            <div className="relative bg-gradient-card border border-border rounded-2xl p-6 shadow-elegant backdrop-blur-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex gap-1.5">
                  <div className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
                  <div className="h-2.5 w-2.5 rounded-full bg-gold/70" />
                  <div className="h-2.5 w-2.5 rounded-full bg-primary/70" />
                </div>
                <span className="text-xs text-muted-foreground font-mono">CONTA PROP · #2841</span>
              </div>
              <div className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider">P&L do dia</span>
                  <span className="font-display text-3xl font-bold text-primary">+R$ 4.820</span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <MiniStat label="Win Rate" value="68%" />
                  <MiniStat label="R:R Médio" value="1:2.4" />
                  <MiniStat label="Trades" value="7" />
                </div>
                <div className="h-32 rounded-lg bg-background/50 border border-border/50 p-3 flex items-end gap-1">
                  {[40, 55, 35, 70, 60, 85, 75, 90, 80, 95, 88, 100].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-sm bg-gradient-to-t from-primary/40 to-primary"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-display text-3xl font-bold text-gradient">{value}</div>
      <div className="text-xs text-muted-foreground uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-background/40 border border-border/50 px-2 py-1.5">
      <div className="text-[10px] text-muted-foreground uppercase">{label}</div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}
