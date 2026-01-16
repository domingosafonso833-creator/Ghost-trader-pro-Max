
import React, { useState } from 'react';

interface Props {
  onLogin: (identity: string) => void;
}

const Login: React.FC<Props> = ({ onLogin }) => {
  const [identity, setIdentity] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity.trim()) return;
    setIsAuthenticating(true);
    let p = 0;
    const interval = setInterval(() => {
      p += 10;
      setProgress(p);
      if (p >= 100) {
        clearInterval(interval);
        onLogin(identity);
      }
    }, 150);
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black flex items-center justify-center p-6">
      <div className="absolute inset-0 neural-grid opacity-20"></div>
      <div className="relative w-full max-w-md text-center">
        <h1 className="text-5xl font-black italic tracking-tighter text-white uppercase mb-8">
          Ghost <span className="text-cyan-400">Trader</span>
        </h1>
        <form onSubmit={handleLogin} className="glass-premium p-10 rounded-[3rem] border-white/5 relative">
          {isAuthenticating ? (
            <div className="py-10">
              <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mb-4">
                <div className="h-full bg-cyan-400" style={{ width: `${progress}%` }}></div>
              </div>
              <p className="text-[10px] font-black text-cyan-400 uppercase tracking-widest">Sincronizando...</p>
            </div>
          ) : (
            <div className="space-y-6">
              <input 
                type="text" 
                placeholder="GHOST_ID"
                value={identity}
                onChange={(e) => setIdentity(e.target.value.toUpperCase())}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-cyan-400 text-center font-mono"
              />
              <button type="submit" className="w-full py-5 bg-cyan-400 text-black rounded-[2rem] font-black uppercase tracking-widest">Acessar Terminal</button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default Login;
