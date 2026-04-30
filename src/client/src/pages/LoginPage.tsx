import { useState } from 'react';
import { LogIn, Terminal, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate, Link } from 'react-router-dom';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoggingIn(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: unknown) {
      console.error(err);
      setError('E-mail ou senha inválidos. Tente novamente.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-12 animate-in zoom-in duration-700 relative">
      <Link 
        to="/" 
        className="w-16 h-16 rounded-2xl bg-gradient-premium flex items-center justify-center shadow-2xl shadow-emerald-500/30 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
        title="Voltar para a Vitrine"
      >
        <Terminal className="text-dark w-10 h-10" />
      </Link>

      <div className="glass p-12 rounded-3xl w-full max-w-md space-y-8 border border-white/10 shadow-2xl">
        <div className="text-center space-y-3">
          <h1 className="text-3xl font-extrabold flex items-center justify-center gap-3">
            <LogIn />
            Acesso ao Sistema
          </h1>
          <p className="text-gray-400">Entre com suas credenciais para continuar.</p>
        </div>

        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            {error}
          </div>
        )}

        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">E-mail</label>
            <input 
              type="email" 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-xl focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/10 outline-none transition-all" 
              placeholder="seu@email.com"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Senha</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-xl focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/10 outline-none transition-all" 
              placeholder="••••••••"
            />
          </div>
          <button 
            type="submit"
            disabled={isLoggingIn}
            className="w-full flex items-center justify-center gap-3 py-4 bg-gradient-premium text-dark font-bold rounded-xl shadow-lg shadow-emerald-500/10 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100 transition-all font-outfit"
          >
            {isLoggingIn ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Autenticando...
              </>
            ) : 'Entrar'}
          </button>
        </form>

        <div className="text-center text-sm text-gray-500">
          Problemas com o acesso? <a href="#" className="text-emerald-400 hover:underline transition-colors">Recuperar Senha</a>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
