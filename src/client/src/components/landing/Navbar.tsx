import { Button } from "@/components/ui/button";
import { TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";

export function Navbar() {
  return (
    <header className="fixed top-0 inset-x-0 z-50 backdrop-blur-xl bg-background/60 border-b border-border/50">
      <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between relative">
        <Link to="/" className="flex items-center gap-2">
          <img 
            src="https://cdn-icons-png.flaticon.com/512/15753/15753726.png" 
            alt="TT Logo" 
            className="h-9 w-9 object-contain"
          />
          <span className="font-display font-bold text-lg tracking-tight text-gradient-brand">
            TT Trading Terminal
          </span>
        </Link>

        {/* Links Centralizados */}
        <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
          <Link to="/planos" className="text-sm font-bold text-muted-foreground hover:text-primary transition-all hover:scale-105 uppercase tracking-widest italic">
            Planos
          </Link>
          <Link to="/sobre" className="text-sm font-bold text-muted-foreground hover:text-primary transition-all hover:scale-105 uppercase tracking-widest italic">
            Sobre
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/login">
            <Button variant="hero" size="sm">Fazer Login</Button>
          </Link>
        </div>
      </nav>
    </header>
  );
}
