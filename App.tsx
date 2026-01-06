
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { analyzeChart } from './services/geminiService';
import { supabase } from './services/supabase';
import { AnalysisResult, MarketSignal, RiskProfile, HistoryItem, MarketSession } from './types';
import AnalysisDisplay from './components/AnalysisDisplay';
import Login from './components/Login';
import confetti from 'canvas-confetti';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(localStorage.getItem('ghost_auth') === 'true');
  const [userKey, setUserKey] = useState(localStorage.getItem('ghost_user_key') || '');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [autoScan, setAutoScan] = useState(false);
  const [scanInterval, setScanInterval] = useState(8200);
  const [lastResult, setLastResult] = useState<AnalysisResult | null>(null);
  const [lastAnalysisTime, setLastAnalysisTime] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [showFullDetails, setShowFullDetails] = useState(false);
  const [riskProfile, setRiskProfile] = useState<RiskProfile>(RiskProfile.MODERATE);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [bankroll, setBankroll] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [dbStatus, setDbStatus] = useState<'online' | 'offline'>('offline');
  const [calibrating, setCalibrating] = useState(false);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [isStealthMode, setIsStealthMode] = useState(false);
  const [xp, setXp] = useState(Number(localStorage.getItem('ghost_xp')) || 0);
  const [latency, setLatency] = useState(0);
  const [showMartingale, setShowMartingale] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const handleLogin = (identity: string) => {
    setUserKey(identity);
    setIsAuthenticated(true);
    localStorage.setItem('ghost_auth', 'true');
    localStorage.setItem('ghost_user_key', identity);
    triggerHaptic(100);
    playSystemSound(880, 'sine', 0.5);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('ghost_auth');
    localStorage.removeItem('ghost_user_key');
  };

  // Market Sessions Logic
  const sessions = useMemo((): MarketSession[] => {
    const hour = new Date(currentTime).getUTCHours();
    return [
      { name: 'LON', isOpen: hour >= 8 && hour <= 16, color: 'bg-emerald-400' },
      { name: 'NY', isOpen: hour >= 13 && hour <= 21, color: 'bg-cyan-400' },
      { name: 'TOK', isOpen: hour >= 0 && hour <= 8, color: 'bg-rose-500' },
      { name: 'SYD', isOpen: hour >= 22 || hour <= 6, color: 'bg-amber-400' },
    ];
  }, [currentTime]);

  const levelInfo = useMemo(() => {
    const level = Math.floor(xp / 1000) + 1;
    const progress = (xp % 1000) / 10;
    const titles = ["Ghost Novice", "Spectral Scout", "Phantom Analyst", "Void Master", "Spectral Legend"];
    return { level, progress, title: titles[Math.min(level - 1, titles.length - 1)] };
  }, [xp]);

  useEffect(() => { localStorage.setItem('ghost_xp', xp.toString()); }, [xp]);
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const clockString = useMemo(() => new Date(currentTime).toLocaleTimeString('pt-BR', { hour12: false }), [currentTime]);

  const stats = useMemo(() => {
    const closed = history.filter(h => h.result);
    const wins = closed.filter(h => h.result === 'WIN').length;
    const rate = closed.length > 0 ? Math.round((wins / closed.length) * 100) : 0;
    const totalProfit = closed.reduce((acc, h) => acc + (h.result === 'WIN' ? 0.8 : -1), 0);
    return { total: history.length, wins, rate, closed: closed.length, totalProfit };
  }, [history]);

  const triggerHaptic = useCallback((pattern: number | number[]) => {
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  }, []);

  const playSystemSound = useCallback((freq: number, type: OscillatorType = 'sine', duration = 0.1) => {
    if (isMuted) return;
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  }, [isMuted]);

  const performAnalysis = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || isAnalyzing || !isAuthenticated) return;
    const startTime = Date.now();
    setIsAnalyzing(true);
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (ctx) {
      canvas.width = 640; 
      canvas.height = (video.videoHeight / video.videoWidth) * 640;
      ctx.filter = 'contrast(1.6) brightness(0.8) saturate(1.4)';
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64Image = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];
      try {
        const result = await analyzeChart(base64Image, riskProfile, bankroll);
        setLatency(Date.now() - startTime);
        setLastAnalysisTime(Date.now());
        setLastResult(result);
        setXp(prev => prev + 25);
        if (result.signal !== MarketSignal.NEUTRAL) {
          playSystemSound(result.signal === 'COMPRAR' ? 660 : 330, 'sine', 0.3);
          triggerHaptic(result.signal === 'COMPRAR' ? 60 : [30, 30]);
          await supabase.from('ghost_history').insert([{
            signal: result.signal,
            pair: result.brokerDetected || 'SPECTRAL SCAN',
            probability: result.probability,
            confidence: result.confidence || 0,
            strategy: result.strategy || 'Ghost v7.5'
          }]);
          fetchHistory();
        }
      } catch (err) { console.warn("Spectral Lag"); } finally { setIsAnalyzing(false); }
    }
  }, [isAnalyzing, riskProfile, bankroll, playSystemSound, triggerHaptic, isAuthenticated]);

  const fetchHistory = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await supabase.from('ghost_history').select('*').order('created_at', { ascending: false }).limit(50);
      if (data) {
        setHistory(data.map(item => ({
          id: item.id.toString(),
          time: new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          signal: item.signal as MarketSignal,
          pair: item.pair,
          probability: item.probability,
          result: item.result,
          created_at: item.created_at
        })));
        setDbStatus('online');
      }
    } catch (e) { setDbStatus('offline'); }
  }, [isAuthenticated]);

  const markResult = async (id: string, result: 'WIN' | 'LOSS') => {
    try {
      await supabase.from('ghost_history').update({ result }).eq('id', id);
      setHistory(prev => prev.map(h => h.id === id ? { ...h, result } : h));
      if (result === 'WIN') {
        setXp(prev => prev + 150);
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#00f2ff', '#ffffff'] });
        triggerHaptic([100, 50, 100]);
        playSystemSound(1200, 'sine', 0.5);
      } else { triggerHaptic(200); playSystemSound(100, 'sawtooth', 0.5); }
    } catch (e) {}
  };

  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    const capabilities = track.getCapabilities() as any;
    if (capabilities.torch) {
      try { await track.applyConstraints({ advanced: [{ torch: !isTorchOn }] } as any); setIsTorchOn(!isTorchOn); } catch (e) {}
    }
  };

  useEffect(() => {
    if (autoScan && isAuthenticated) {
      performAnalysis();
      timerRef.current = window.setInterval(performAnalysis, scanInterval);
    } else { if (timerRef.current) clearInterval(timerRef.current); }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [autoScan, performAnalysis, scanInterval, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      setCalibrating(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } } });
        if (videoRef.current) { videoRef.current.srcObject = stream; streamRef.current = stream; }
        fetchHistory();
      } catch (e) {}
      setTimeout(() => setCalibrating(false), 2500);
    })();
    return () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(t => t.stop());
        }
    }
  }, [fetchHistory, isAuthenticated]);

  const signalStyles = useMemo(() => {
    const isStale = !lastAnalysisTime || (Date.now() - lastAnalysisTime > 14000);
    if (isStale) return { text: 'text-white/10', glow: 'bg-transparent', label: 'STANDBY' };
    if (lastResult?.signal === 'COMPRAR') return { text: 'text-[#00f2ff]', glow: 'bg-[#00f2ff]/15', label: 'BUY ALERT' };
    if (lastResult?.signal === 'VENDER') return { text: 'text-[#ff006e]', glow: 'bg-[#ff006e]/15', label: 'SELL ALERT' };
    return { text: 'text-amber-400', glow: 'bg-amber-400/5', label: 'SCANNING' };
  }, [lastResult, lastAnalysisTime, currentTime]);

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className={`relative h-screen w-screen bg-black overflow-hidden text-white transition-opacity duration-1000 ${isStealthMode ? 'opacity-10' : 'opacity-100'}`}>
      
      {/* Background Feed */}
      <div className={`absolute inset-0 z-0 transition-all duration-1000 ${signalStyles.glow}`}>
        <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover opacity-60 contrast-[1.4]" />
        <div className="absolute inset-0 neural-grid"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black"></div>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {/* Interface HUD */}
      <div className="relative z-20 h-full flex flex-col justify-between p-8 pt-14">
        
        {/* Header HUD */}
        <div className="flex justify-between items-start">
           <div className="space-y-1">
              <div className="flex items-center space-x-3">
                 <div className={`w-2 h-2 rounded-full ${autoScan ? 'bg-cyan-400 pulse-cyan' : 'bg-white/10'}`}></div>
                 <h1 className="text-xs font-black uppercase tracking-[0.4em] text-white/90">Spectral Singularity</h1>
              </div>
              <div className="text-[10px] font-black italic text-cyan-400 mono">
                {userKey} • {clockString} <span className="text-white/20 not-italic ml-2 text-[8px]">{latency}ms</span>
              </div>
              
              {/* Sessions HUD */}
              <div className="flex space-x-2 mt-3">
                 {sessions.map(s => (
                   <div key={s.name} className="flex items-center space-x-1">
                      <div className={`w-1 h-1 rounded-full ${s.isOpen ? s.color : 'bg-white/10'}`}></div>
                      <span className={`text-[7px] font-black uppercase tracking-widest ${s.isOpen ? 'text-white' : 'text-white/20'}`}>{s.name}</span>
                   </div>
                 ))}
              </div>
           </div>
           
           <div className="flex space-x-2">
              <button onClick={() => setShowMartingale(!showMartingale)} className={`w-12 h-12 rounded-2xl glass-premium flex items-center justify-center ${showMartingale ? 'text-amber-400' : 'text-white/30'}`}>🧮</button>
              <button onClick={() => setIsSettingsOpen(true)} className="w-12 h-12 rounded-2xl glass-premium flex items-center justify-center text-white/30">⚙️</button>
              <button onClick={() => setIsHistoryOpen(true)} className="w-12 h-12 rounded-2xl glass-premium flex items-center justify-center">📊</button>
           </div>
        </div>

        {/* Center Signal - Clickable for details */}
        <div className="flex flex-col items-center justify-center flex-grow -mt-32">
           {lastResult && autoScan && lastAnalysisTime && (Date.now() - lastAnalysisTime < 14000) && (
             <div 
               onClick={() => setShowFullDetails(true)} 
               className="text-center animate-in zoom-in duration-500 cursor-pointer pointer-events-auto active:scale-95 transition-transform"
             >
                <div className="text-[9px] font-black text-white/30 tracking-[1.2em] mb-4 uppercase">{signalStyles.label}</div>
                <div className={`text-[110px] font-black italic tracking-tighter leading-none ${signalStyles.text} drop-shadow-[0_0_35px_rgba(0,0,0,0.8)]`}>
                   {lastResult.signal}
                </div>
                {lastResult.noiseLevel === 'ALTO' && (
                  <div className="text-[8px] font-black text-rose-500 uppercase tracking-widest mt-4 bg-rose-500/10 px-4 py-1 rounded-full">⚠️ EXCESSO DE RUÍDO</div>
                )}
                <div className="mt-8 flex space-x-4 items-center justify-center">
                   <div className="glass-premium px-6 py-2 rounded-full text-[10px] font-black tracking-widest mono border-white/5">{lastResult.entryTime}</div>
                   <div className="glass-premium px-6 py-2 rounded-full text-[10px] font-black text-cyan-400 mono border-white/5">{lastResult.probability}%</div>
                </div>
                
                {/* Sentiment Meter */}
                <div className="mt-8 w-40 h-1 bg-white/5 rounded-full overflow-hidden mx-auto">
                   <div 
                     className="h-full bg-cyan-400 transition-all duration-1000 shadow-[0_0_10px_rgba(0,242,255,0.5)]" 
                     style={{ width: `${lastResult.marketSentiment || 50}%` }}
                   ></div>
                </div>
                <div className="text-[6px] font-black text-white/20 uppercase tracking-[0.3em] mt-2">Market Sentiment</div>
             </div>
           )}
        </div>

        {/* Martingale Panel Overlay */}
        {showMartingale && (
          <div className="absolute top-40 right-8 z-50 glass-premium p-6 rounded-3xl border-amber-500/20 w-48 animate-in slide-in-from-right duration-300">
             <div className="text-[8px] font-black uppercase text-amber-400 mb-4 tracking-widest">Martingale Engine</div>
             <div className="space-y-2">
                {[1, 2, 3].map(g => (
                   <div key={g} className="flex justify-between items-center bg-white/5 p-2 rounded-xl border border-white/5">
                      <span className="text-[8px] font-black text-white/40">GEN {g}</span>
                      <span className="text-xs font-black mono text-cyan-400">${(bankroll * 0.02 * (2.2 ** g)).toFixed(2)}</span>
                   </div>
                ))}
             </div>
          </div>
        )}

        {/* Bottom Layer */}
        <div className="space-y-6">
           <div className="flex justify-between items-end px-2">
              <div className="space-y-1">
                 <div className="text-[7px] font-black text-white/20 uppercase tracking-widest">Market Status</div>
                 <div className={`text-xs font-black italic tracking-widest ${lastResult?.marketHealth === 'PERIGOSO' ? 'text-rose-500' : 'text-cyan-400'}`}>
                    {lastResult?.marketHealth || 'READY'}
                 </div>
              </div>
              <div className="flex items-center space-x-4">
                 <div className="text-right">
                    <div className="text-[7px] font-black text-white/20 uppercase tracking-widest">XP Progress</div>
                    <div className="text-xs font-black text-white/90">LVL {levelInfo.level}</div>
                 </div>
                 <div className="w-12 h-12 rounded-full border-2 border-white/10 flex items-center justify-center relative">
                    <svg className="w-full h-full -rotate-90">
                       <circle cx="24" cy="24" r="20" fill="transparent" stroke="currentColor" strokeWidth="2" className="text-white/5" />
                       <circle cx="24" cy="24" r="20" fill="transparent" stroke="currentColor" strokeWidth="2" strokeDasharray="126" strokeDashoffset={126 - (126 * levelInfo.progress / 100)} className="text-cyan-400 transition-all duration-1000" />
                    </svg>
                    <span className="absolute text-[8px] font-black">{levelInfo.level}</span>
                 </div>
              </div>
           </div>

           <div className="flex space-x-3">
              <button onClick={() => setBankroll(b => b + 10)} className="flex-1 glass-premium p-5 rounded-[2.5rem] flex flex-col items-center active:bg-white/5 border-white/5">
                 <span className="text-[7px] font-black text-white/30 uppercase tracking-widest mb-1">Balance</span>
                 <div className="text-lg font-black text-cyan-400 mono">${bankroll}</div>
              </button>
              <button onClick={() => { 
                const profs = [RiskProfile.CONSERVATIVE, RiskProfile.MODERATE, RiskProfile.AGGRESSIVE];
                setRiskProfile(profs[(profs.indexOf(riskProfile) + 1) % profs.length]);
              }} className="flex-1 glass-premium p-5 rounded-[2.5rem] flex flex-col items-center active:bg-white/5 border-white/5">
                 <span className="text-[7px] font-black text-white/30 uppercase tracking-widest mb-1">Strategy</span>
                 <span className="text-xs font-black uppercase tracking-widest">{riskProfile}</span>
              </button>
           </div>

           <div className="flex space-x-4 pb-4">
              <button 
                onClick={() => { setAutoScan(!autoScan); triggerHaptic(100); }}
                className={`flex-grow py-7 rounded-[2.5rem] font-black text-xs tracking-[1em] transition-all
                  ${autoScan ? 'bg-rose-600/10 border border-rose-500/30 text-rose-500' : 'bg-cyan-400 text-black shadow-[0_0_50px_rgba(0,242,255,0.4)]'}`}
              >
                {autoScan ? 'BREAK LINK' : 'ESTABLISH LINK'}
              </button>
              <button onClick={() => setIsStealthMode(!isStealthMode)} className="glass-premium w-20 rounded-[2.5rem] flex items-center justify-center text-white/30">
                 {isStealthMode ? '👁️' : '👻'}
              </button>
           </div>
        </div>
      </div>

      {/* Pro Settings Slide-up */}
      {isSettingsOpen && (
        <div className="absolute inset-0 z-[60] bg-black/95 backdrop-blur-3xl p-10 animate-in slide-in-from-bottom duration-500">
           <div className="flex justify-between items-center mb-10">
              <h2 className="text-3xl font-black italic text-cyan-400 uppercase tracking-tighter text-glow">Pro Configuration</h2>
              <button onClick={() => setIsSettingsOpen(false)} className="text-5xl font-light text-white/20">&times;</button>
           </div>
           <div className="space-y-8">
              <div className="glass-premium p-8 rounded-[2.5rem] border-white/5">
                 <div className="flex justify-between items-center mb-6">
                    <span className="text-xs font-black uppercase tracking-widest">Scan Frequency</span>
                    <span className="text-xs font-black text-cyan-400 mono">{scanInterval}ms</span>
                 </div>
                 <input type="range" min="3000" max="15000" step="500" value={scanInterval} onChange={(e) => setScanInterval(Number(e.target.value))} className="w-full accent-cyan-400 bg-white/10 h-2 rounded-full appearance-none" />
                 <div className="flex justify-between mt-4 text-[7px] font-black text-white/20 uppercase tracking-widest">
                    <span>High Frequency</span>
                    <span>Sniper Mode</span>
                 </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                 <button onClick={() => { setIsMuted(!isMuted); triggerHaptic(20); }} className={`p-6 rounded-3xl border ${isMuted ? 'border-rose-500/30 bg-rose-500/5' : 'border-white/5 bg-white/5'} flex flex-col items-center`}>
                    <span className="text-[24px] mb-2">{isMuted ? '🔇' : '🔊'}</span>
                    <span className="text-[8px] font-black uppercase tracking-widest">Audio Link</span>
                 </button>
                 <button onClick={toggleTorch} className={`p-6 rounded-3xl border ${isTorchOn ? 'border-cyan-400/30 bg-cyan-400/5' : 'border-white/5 bg-white/5'} flex flex-col items-center`}>
                    <span className="text-[24px] mb-2">{isTorchOn ? '💡' : '🔦'}</span>
                    <span className="text-[8px] font-black uppercase tracking-widest">Spectral Flash</span>
                 </button>
              </div>

              <button 
                onClick={handleLogout}
                className="w-full py-5 rounded-[2rem] border border-rose-500/30 text-rose-500 text-[10px] font-black uppercase tracking-[0.4em]"
              >
                Terminate Session
              </button>
           </div>
        </div>
      )}

      {/* History Slide-over */}
      {isHistoryOpen && (
        <div className="absolute inset-0 z-50 bg-black/98 backdrop-blur-3xl p-10 animate-in slide-in-from-right duration-500 overflow-y-auto">
           <div className="flex justify-between items-center mb-10">
              <h2 className="text-3xl font-black italic text-cyan-400 tracking-tighter uppercase">Spectral Log</h2>
              <button onClick={() => setIsHistoryOpen(false)} className="text-5xl font-light text-white/20">&times;</button>
           </div>
           
           <div className="grid grid-cols-2 gap-4 mb-10">
              <div className="glass-premium p-6 rounded-3xl border-white/5 text-center">
                 <div className="text-[8px] font-black text-white/30 uppercase mb-1">Total Accuracy</div>
                 <div className="text-3xl font-black italic text-white/90">{stats.rate}%</div>
              </div>
              <div className="glass-premium p-6 rounded-3xl border-white/5 text-center">
                 <div className="text-[8px] font-black text-white/30 uppercase mb-1">Growth Factor</div>
                 <div className={`text-3xl font-black italic ${stats.totalProfit >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
                    {stats.totalProfit > 0 ? '+' : ''}{stats.totalProfit.toFixed(1)}
                 </div>
              </div>
           </div>

           <div className="space-y-5 pb-20">
              {history.length === 0 ? (
                <div className="text-center py-20 opacity-20 text-xs font-black uppercase tracking-[0.5em]">No log data available</div>
              ) : (
                history.map(h => (
                  <div key={h.id} className="glass-premium p-6 rounded-[2.5rem] border-white/5 flex flex-col space-y-6">
                    <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-4">
                          <div className={`w-1 h-10 rounded-full ${h.signal === 'COMPRAR' ? 'bg-cyan-400 shadow-[0_0_10px_#00f2ff]' : 'bg-rose-500 shadow-[0_0_10px_#ff006e]'}`}></div>
                          <div>
                              <div className={`text-xl font-black italic ${h.signal === 'COMPRAR' ? 'text-cyan-400' : 'text-rose-500'}`}>{h.signal}</div>
                              <div className="text-[9px] font-bold text-white/20 uppercase mono">{h.pair} • {h.time}</div>
                          </div>
                        </div>
                        <div className="text-right text-xl font-black italic text-white/80">{h.probability}%</div>
                    </div>
                    {!h.result ? (
                      <div className="flex space-x-3">
                          <button onClick={() => markResult(h.id, 'WIN')} className="flex-1 py-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-[10px] font-black text-emerald-400 uppercase tracking-widest">Gain</button>
                          <button onClick={() => markResult(h.id, 'LOSS')} className="flex-1 py-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-[10px] font-black text-rose-400 uppercase tracking-widest">Loss</button>
                      </div>
                    ) : (
                      <div className={`py-4 rounded-2xl text-[10px] font-black uppercase text-center tracking-[0.6em] ${h.result === 'WIN' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' : 'bg-rose-500/20 text-rose-400 border-rose-500/40'}`}>
                          {h.result}
                      </div>
                    )}
                  </div>
                ))
              )}
           </div>
        </div>
      )}

      {/* Full Analysis UI Overlay */}
      {showFullDetails && lastResult && <AnalysisDisplay result={lastResult} onClose={() => setShowFullDetails(false)} />}

      {/* Boot/Calibration Sequence */}
      {calibrating && (
        <div className="absolute inset-0 z-[100] bg-black flex flex-col items-center justify-center p-10 text-center">
           <div className="w-48 h-[1px] bg-white/10 relative overflow-hidden mb-8">
              <div className="absolute inset-0 bg-cyan-400 animate-[scan-line_2.5s_infinite]"></div>
           </div>
           <h2 className="text-xs font-black tracking-[1em] text-cyan-400 uppercase animate-pulse">Establishing Neural Link</h2>
           <div className="mt-8 space-y-2 text-[6px] font-bold text-white/20 uppercase tracking-[0.2em] mono text-left">
              <div>> INITIALIZING SPECTRAL_NODE_7.5...</div>
              <div>> CALIBRATING CAMERA_ARRAY... [OK]</div>
              <div>> SYNCING MARKET_SESSIONS... [OK]</div>
              <div>> BYPASSING LATENCY_BUFFER... [OK]</div>
              <div className="animate-pulse">> AWAITING STABLE_FEED...</div>
           </div>
        </div>
      )}

      {/* Processing HUD Overlay */}
      {isAnalyzing && (
        <div className="absolute inset-0 z-40 bg-black/60 backdrop-blur-xl flex flex-col items-center justify-center">
           <div className="relative w-28 h-28">
              <div className="absolute inset-0 border-[3px] border-cyan-500/10 rounded-full"></div>
              <div className="absolute inset-0 border-[3px] border-t-cyan-400 rounded-full animate-spin"></div>
              <div className="absolute inset-8 border border-rose-500/30 rounded-full animate-ping"></div>
           </div>
           <div className="mt-10 text-[9px] font-black text-cyan-400 tracking-[1.2em] uppercase animate-pulse">Spectral Scanning...</div>
        </div>
      )}
    </div>
  );
};

export default App;
