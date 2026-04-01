import { Mail, Globe } from 'lucide-react';

const LinkedinIcon = ({ className }: { className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const ContactPage = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-16 animate-in slide-in-from-bottom duration-1000">
      <section className="text-center space-y-6">
        <h1 className="text-5xl font-bold">Contato e <span className="text-gradient">Parcerias</span></h1>
        <p className="text-xl text-gray-400">Entre em contato para saber mais sobre a plataforma ou propor parcerias.</p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <a 
          href="mailto:arthursabino08@gmail.com"
          className="glass p-10 rounded-3xl space-y-6 glass-hover group border border-white/5"
        >
          <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-2xl w-fit group-hover:scale-110 transition-transform">
            <Mail className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-2xl font-bold">E-mail Profissional</h3>
            <p className="text-gray-400 mt-2">arthursabino08@gmail.com</p>
          </div>
        </a>

        <a 
          href="https://www.linkedin.com/in/arthur-vasconcelos-a10603263/"
          target="_blank"
          rel="noopener noreferrer" 
          className="glass p-10 rounded-3xl space-y-6 glass-hover group border border-white/5"
        >
          <div className="p-4 bg-blue-500/10 text-blue-400 rounded-2xl w-fit group-hover:scale-110 transition-transform">
            <LinkedinIcon className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-2xl font-bold">LinkedIn</h3>
            <p className="text-gray-400 mt-2">Conecte-se comigo profissionalmente</p>
          </div>
        </a>
      </div>

      <section className="glass p-10 rounded-3xl border border-white/5 space-y-8">
        <h2 className="text-3xl font-bold flex items-center gap-4">
          <Globe className="text-indigo-400" />
          Perfil Profissional
        </h2>
        <div className="space-y-6 text-lg text-gray-300 leading-relaxed">
          <p>
            Idealizador do <span className="text-emerald-400 font-bold">TT Trading Terminal</span>, apaixonado por tecnologia e mercados financeiros.
          </p>
          <p>
            Minha missão é democratizar ferramentas profissionais de trading através da inteligência de dados e IA, proporcionando aos traders as mesmas ferramentas utilizadas por grandes instituições.
          </p>
        </div>
      </section>
    </div>
  );
};

export default ContactPage;
