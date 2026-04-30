import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export function CTA() {
  return (
    <section className="py-28">
      <div className="max-w-4xl mx-auto px-6 text-center">
        <div className="relative rounded-3xl bg-gradient-card border border-primary/30 p-12 md:p-16 shadow-glow overflow-hidden">
          <div className="absolute inset-0 bg-gradient-hero opacity-60 pointer-events-none" />
          <div className="relative space-y-6">
            <h2 className="font-display text-4xl md:text-5xl font-bold tracking-tight">
              Pare de operar no <span className="text-gradient">improviso</span>.
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Junte-se a traders disciplinados que transformaram dados, IA e mentoria em vantagem real.
            </p>
            <div className="flex flex-wrap gap-4 justify-center pt-4">
              <Link to="/planos">
                <Button variant="hero" size="xl" className="shadow-glow shadow-primary/20">
                  Quero ter acesso
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="glass" size="xl">Fazer Login</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
