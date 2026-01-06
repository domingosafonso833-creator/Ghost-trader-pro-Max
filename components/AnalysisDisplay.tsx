
import React from 'react';
import { AnalysisResult, MarketSignal } from '../types';

interface Props {
  result: AnalysisResult;
  onClose: () => void;
}

const AnalysisDisplay: React.FC<Props> = ({ result, onClose }) => {
  const isBuy = result.signal === MarketSignal.BUY;
  const isSell = result.signal === MarketSignal.SELL;
  
  const ui = isBuy 
    ? { color: 'text-[#00f2ff]', bg: 'bg-[#00f2ff]/5', border: 'border-[#00f2ff]/30', glow: 'shadow-[0_0_30px_rgba(0,242,255,0.2)]' }
    : isSell 
    ? { color: 'text-[#ff006e]', bg: 'bg-[#ff006e]/5', border: 'border-[#ff006e]/30', glow: 'shadow-[0_0_30px_rgba(255,0,110,0.2)]' }
    : { color: 'text-amber-400', bg: 'bg-amber-400/5', border: 'border-amber-400/30', glow: '' };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-black/95 backdrop-blur-3xl overflow-y-auto p-10 animate-in fade-in zoom-in duration-300">
      
      {/* HUD Header */}
      <div className="flex justify-between items-center mb-12">
        <div className="space-y-1">
          <h2 className="text-4xl font-black italic tracking-tighter uppercase text-white glitch-text">Ghost Data</h2>
          <div className="flex items-center space-x-3 mt-2">
            <span className="text-[10px] font-black text-cyan-400 tracking-[0.4em] uppercase">{result.brokerDetected || "Neural Link Active"}</span>
            <div className="w-1.5 h-1.5 bg-white/20 rounded-full"></div>
            <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Conf: {result.probability}%</span>
          </div>
        </div>
        <button onClick={onClose} className="w-16 h-16 glass-premium rounded-[2rem] flex items-center justify-center text-4xl text-white/30 border-white/5">&times;</button>
      </div>

      {/* Verdict Panel */}
      <div className={`rounded-[3.5rem] p-12 border ${ui.border} ${ui.bg} ${ui.glow} mb-10 text-center relative overflow-hidden`}>
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
        <span className="text-[10px] font-black uppercase tracking-[1em] text-white/20 mb-6 block">Neural Verdict</span>
        <div className={`text-[90px] font-black mb-6 tracking-tighter italic ${ui.color}`}>{result.signal}</div>
        <div className="text-2xl font-black text-white/90 uppercase tracking-[0.4em] mono">
           Target: <span className="underline decoration-[#00f2ff] underline-offset-8 decoration-2">{result.entryTime}</span>
        </div>
      </div>

      {/* Detailed Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        <div className="glass-premium p-8 rounded-[2.5rem] border-white/5">
          <span className="text-[10px] font-black text-cyan-400 uppercase tracking-widest block mb-4">Structural Scan</span>
          <p className="text-sm font-medium text-white/80 leading-relaxed italic">"{result.explanation}"</p>
        </div>
        <div className="glass-premium p-8 rounded-[2.5rem] border-white/5">
          <span className="text-[10px] font-black text-rose-400 uppercase tracking-widest block mb-4">Neural Instruction</span>
          <p className="text-sm font-black text-white leading-relaxed uppercase tracking-wide">{result.userAction}</p>
        </div>
      </div>

      <div className="space-y-8 pb-32">
        <section className="glass-premium p-8 rounded-[2.5rem] border-white/5">
          <h3 className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-6">Execution Strategy</h3>
          <div className="space-y-6">
             <div>
                <span className="text-[9px] font-bold text-cyan-400 uppercase block mb-1">Dynamics</span>
                <p className="text-sm text-white/70 italic">"{result.dynamics}"</p>
             </div>
             <div>
                <span className="text-[9px] font-bold text-[#ff006e] uppercase block mb-1">Profit Path</span>
                <p className="text-sm text-white/70 italic">"{result.profitPath}"</p>
             </div>
          </div>
        </section>

        <section className="glass-premium p-8 rounded-[2.5rem] border-white/5">
          <h3 className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-6">Technical Configuration</h3>
          <p className="text-sm font-bold text-white mb-4">{result.bankrollAdvice}</p>
          <div className="flex flex-wrap gap-3">
            {result.indicators?.map((ind, i) => (
              <span key={i} className="px-5 py-2 bg-white/5 text-[10px] font-black rounded-xl border border-white/5 uppercase tracking-widest">{ind}</span>
            ))}
          </div>
        </section>

        {result.riskWarning && (
          <section className="bg-rose-500/10 p-8 rounded-[2.5rem] border border-rose-500/20">
            <span className="text-[10px] font-black text-rose-500 uppercase tracking-[0.5em] block mb-3">⚠️ Critical Alert</span>
            <p className="text-white/80 text-xs font-bold leading-relaxed">{result.riskWarning}</p>
          </section>
        )}
      </div>

      {/* Exit Trigger */}
      <div className="fixed bottom-10 left-10 right-10 z-[70]">
        <button 
          onClick={onClose}
          className="w-full py-7 bg-white text-black rounded-[3rem] font-black text-xl shadow-[0_20px_50px_rgba(255,255,255,0.2)] active:scale-[0.98] transition-all uppercase tracking-[0.3em]"
        >
          Resume Monitor
        </button>
      </div>
    </div>
  );
};

export default AnalysisDisplay;
