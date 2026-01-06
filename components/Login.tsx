
import React, { useState, useEffect } from 'react';

interface Props {
  onLogin: (identity: string) => void;
}

const Login: React.FC<Props> = ({ onLogin }) => {
  const [identity, setIdentity] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [status, setStatus] = useState('AWAITING IDENTITY_KEY');
  const [progress, setProgress] = useState(0);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity.trim()) return;

    setIsAuthenticating(true);
    setStatus('ESTABLISHING NEURAL_LINK...');
    
    // Simulação de handshake futurista
    let p = 0;
    const interval = setInterval(() => {
      p += Math.random() * 15;
      if (p >= 100) {
        p = 100;
        clearInterval(interval);
        setStatus('IDENTITY VERIFIED');
        setTimeout(() => onLogin(identity), 800);
      } else if (p > 70) {
        setStatus('DECRYPTING SPECTRAL_NODE...');
      } else if (p > 40) {
        setStatus('CALIBRATING BIOMETRICS...');
      }
      setProgress(p);
    }, 150);
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black flex items-center justify-center p-6 overflow-hidden">
      {/* Background Decor */}
      <div className="absolute inset-0 neural-grid opacity-20"></div>
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/10 blur-[120px] rounded-full animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-rose-500/10 blur-[120px] rounded-full animate-pulse"></div>

      <div className="relative w-full max-w-md">
        <div className="text-center mb-12">
          <div className="inline-block px-4 py-1 rounded-full border border-cyan-400/30 bg-cyan-400/5 text-[8px] font-black tracking-[0.5em] text-cyan-400 uppercase mb-4 animate-pulse">
            Terminal Access v7.5
          </div>
          <h1 className="text-5xl font-black italic tracking-tighter text-white uppercase leading-none italic mb-2">
            Ghost <span className="text-cyan-400">Trader</span>
          </h1>
          <p className="text-[10px] font-bold text-white/20 uppercase tracking-[0.3em]">Spectral Singularity Protocol</p>
        </div>

        <form onSubmit={handleLogin} className="glass-premium p-10 rounded-[3rem] border-white/5 relative overflow-hidden">
          {isAuthenticating && (
            <div className="absolute inset-0 bg-black/90 backdrop-blur-xl z-10 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mb-6">
                <div 
                  className="h-full bg-cyan-400 shadow-[0_0_15px_#00f2ff] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <div className="text-[10px] font-black text-cyan-400 tracking-[0.5em] uppercase animate-pulse mb-2">{status}</div>
              <div className="text-[8px] font-mono text-white/20 uppercase tracking-widest">{progress.toFixed(0)}% COMPLETE</div>
            </div>
          )}

          <div className="space-y-8">
            <div className="space-y-2">
              <label className="text-[9px] font-black text-white/30 uppercase tracking-[0.3em] ml-2">Neural Identity Key</label>
              <input 
                type="text" 
                placeholder="ENTER_GHOST_ID"
                value={identity}
                onChange={(e) => setIdentity(e.target.value.toUpperCase())}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 px-6 font-mono text-cyan-400 text-sm focus:outline-none focus:border-cyan-400/50 transition-all placeholder:text-white/10"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-black text-white/30 uppercase tracking-[0.3em] ml-2">Secure Port</label>
              <input 
                type="password" 
                placeholder="••••••••"
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 px-6 font-mono text-cyan-400 text-sm focus:outline-none focus:border-cyan-400/50 transition-all placeholder:text-white/10"
              />
            </div>

            <button 
              type="submit"
              disabled={!identity.trim()}
              className="w-full py-6 bg-cyan-400 text-black rounded-[2rem] font-black text-xs uppercase tracking-[0.4em] shadow-[0_15px_40px_-10px_rgba(0,242,255,0.4)] active:scale-95 transition-all disabled:opacity-20 disabled:grayscale"
            >
              Sync Identity
            </button>
          </div>
        </form>

        <div className="mt-10 flex flex-col items-center space-y-4">
          <div className="flex space-x-6 opacity-20">
            <div className="text-[8px] font-black uppercase tracking-widest">Biometric-X</div>
            <div className="text-[8px] font-black uppercase tracking-widest">TLS 1.3</div>
            <div className="text-[8px] font-black uppercase tracking-widest">AES-256</div>
          </div>
          <p className="text-[8px] font-medium text-white/10 uppercase tracking-widest leading-relaxed text-center max-w-[250px]">
            Access restricted to authorized ghosts only. Unauthorized attempts will trigger a spectral lockdown.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
