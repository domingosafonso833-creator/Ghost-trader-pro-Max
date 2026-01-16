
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
          <h2 className="text-4xl font-black italic tracking-tighter uppercase text-white">Ghost Data</h2>
          <div className="flex items-center space-x-3 mt-2">
            <span className="text-[10px] font-black text-cyan-400 tracking-[0.4em] uppercase">{result.brokerDetected || "Neural Link Active"}</span>
          </div>
        </div>
        <button onClick={onClose} className="w-16 h-16 glass-premium rounded-[2rem] flex items-center justify-center text-4xl text-white/30 border-white/5">&times;</button>
      </div>

      {/* Verdict Panel */}
      <div className={`rounded-[3.5rem] p-12 border ${ui.border} ${ui.bg} ${ui.glow} mb-10 text-center relative overflow-hidden`}>
        <span className="text-[10px] font-black uppercase tracking-[1em] text-white/20 mb-6 block">Neural Verdict</span>
        <div className={`text-[90px] font-black mb-6 tracking-tighter italic ${ui.color}`}>{result.signal}</div>
        <div className="text-xl font-black text-white/90 uppercase tracking-[0.4em] mono">
           Timeframe: <span className="underline decoration-[#00f2ff] underline-offset-8 decoration-2">{result.bestTimeframe}</span>
        </div>
      </div>

      {/* Mentor Guidance (New Section) */}
      <div className="bg-cyan-400/10 p-8 rounded-[2.5rem] border border-cyan-400/20 mb-10">
        <span className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.5em] block mb-4">🛡️ Mentoria de Assertividade</span>
        <p className="text-white font-bold leading-relaxed italic text-lg">"{result.accuracyGuidance}"</p>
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
