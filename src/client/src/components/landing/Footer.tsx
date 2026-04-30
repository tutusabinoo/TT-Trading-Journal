import { TrendingUp } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border/50 py-12">
      <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <img 
            src="https://cdn-icons-png.flaticon.com/512/15753/15753726.png" 
            alt="TT Logo" 
            className="h-8 w-8 object-contain"
          />
          <span className="font-display font-bold text-gradient-brand">TT Trading Terminal</span>
        </div>
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} TT Trading Terminal. Disciplina, dados e mentoria.
        </p>
      </div>
    </footer>
  );
}
