
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { analyzeChart, generateVoiceExplanation } from './services/geminiService';
import { supabase } from './services/supabase';
import { AnalysisResult, MarketSignal, RiskProfile, HistoryItem, OperationTimeframe } from './types';
import AnalysisDisplay from './components/AnalysisDisplay';
import Login from './components/Login';
import confetti from 'canvas-confetti';

function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number) {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
  }
  return buffer;
}

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(localStorage.getItem('ghost_auth') === 'true');
  const [userKey, setUserKey] = useState(localStorage.getItem('ghost_user_key') || '');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [autoScan, setAutoScan] = useState(false);
  const [lastResult, setLastResult] = useState<AnalysisResult | null>(null);
  const [lastAnalysisTime, setLastAnalysisTime] = useState<number | null>(null);
  const [showFullDetails, setShowFullDetails] = useState(false);
  const [riskProfile, setRiskProfile] = useState<RiskProfile>(RiskProfile.MODERATE);
  const [selectedTimeframe, setSelectedTimeframe] = useState<OperationTimeframe>('M1');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [bankroll, setBankroll] = useState(Number(localStorage.getItem('ghost_bankroll')) || 100);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [xp, setXp] = useState(Number(localStorage.getItem('ghost_xp')) || 0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const handleLogin = (identity: string) => {
    localStorage.setItem('ghost_auth', 'true');
    localStorage.setItem('ghost_user_key', identity);
    setIsAuthenticated(true);
    setUserKey(identity);
  };

  const speak = useCallback(async (text: string) => {
    if (isMuted) return;
    const audioData = await generateVoiceExplanation(text);
    if (audioData) {
      if (!audioContextRef.current) audioContextRef.current = new AudioContext({ sampleRate: 24000 });
      const ctx = audioContextRef.current;
      const buffer = await decodeAudioData(decodeBase64(audioData), ctx, 24000, 1);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start();
    }
  }, [isMuted]);

  const performAnalysis = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || isAnalyzing || !isAuthenticated) return;
    setIsAnalyzing(true);
    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      canvas.width = 640; canvas.height = (video.videoHeight / video.videoWidth) * 640;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
      try {
        const result = await analyzeChart(base64, riskProfile, bankroll, selectedTimeframe);
        setLastResult(result);
        setLastAnalysisTime(Date.now());
        setXp(p => p + 25);
        speak(`${result.narrative}. ${result.timingInstruction}.`);
        if (result.signal !== MarketSignal.NEUTRAL) {
          await supabase.from('ghost_history').insert([{ signal: result.signal, pair: 'SCAN', probability: result.probability }]);
        }
      } catch (e) { speak("Ruído no sinal gráfico. Reajustando."); }
      finally { setIsAnalyzing(false); }
    }
  }, [isAnalyzing, riskProfile, bankroll, isAuthenticated, speak, selectedTimeframe]);

  useEffect(() => {
    if (autoScan && isAuthenticated) {
      const t = setInterval(performAnalysis, 20000);
      return () => clearInterval(t);
    }
  }, [autoScan, performAnalysis, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then(s => { if (videoRef.current) videoRef.current.srcObject = s; });
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) return <Login onLogin={handleLogin} />;

  return (
    <div className="relative h-screen w-screen bg-black text-white overflow-hidden">
      <video ref={videoRef} autoPlay playsInline className="absolute inset-0 w-full h-full object-cover opacity-30" />
      <div className="absolute inset-0 neural-grid"></div>
      
      {/* OVERLAYS SPECTRAIS */}
      {lastResult && lastAnalysisTime && (Date.now() - lastAnalysisTime < 40000) && (
        <>
          <div className="absolute left-0 right-0 h-[2px] bg-rose-500/50 shadow-[0_0_15px_red] z-10" style={{ top: `${lastResult.resistanceLevel}%` }} />
          <div className="absolute left-0 right-0 h-[2px] bg-cyan-400/50 shadow-[0_0_15px_cyan] z-10" style={{ top: `${lastResult.supportLevel}%` }} />
        </>
      )}

      <div className="relative z-20 p-6 pt-12 flex justify-between">
        <div>
          <h2 className="text-[10px] font-black tracking-widest uppercase">Ghost Mentor v9.0</h2>
          <p className="text-[9px] text-cyan-400 mono">STRAT: {lastResult?.strategy || 'SCANNING...'}</p>
        </div>
        <button onClick={() => setIsMuted(!isMuted)} className="w-10 h-10 glass-premium rounded-xl">{isMuted ? '🔇' : '🔊'}</button>
      </div>

      <div className="relative z-20 flex justify-center space-x-2 my-2">
        {(['M1', 'M5', 'M15'] as OperationTimeframe[]).map(tf => (
          <button key={tf} onClick={() => {setSelectedTimeframe(tf); speak(`Tempo ${tf} ativo.`);}} 
            className={`px-4 py-2 rounded-xl text-[10px] font-black border ${selectedTimeframe === tf ? 'bg-cyan-400 text-black border-cyan-400' : 'bg-black/40 border-white/5'}`}>{tf}</button>
        ))}
      </div>

      <div className="relative z-20 flex-grow flex flex-col items-center justify-center -mt-10 px-8">
        {lastResult ? (
          <div className="text-center" onClick={() => setShowFullDetails(true)}>
            <div className={`text-[90px] font-black italic tracking-tighter leading-none ${lastResult.signal === 'COMPRAR' ? 'text-cyan-400' : 'text-rose-500'}`}>{lastResult.signal}</div>
            <div className="mt-4 text-[12px] font-black uppercase tracking-[0.3em]">{lastResult.timingInstruction}</div>
            <div className="mt-4 p-4 glass-premium rounded-2xl text-[10px] font-bold text-cyan-400/80 italic">"{lastResult.narrative}"</div>
          </div>
        ) : <p className="opacity-30 text-[10px] uppercase tracking-widest">Aguardando Gráfico {selectedTimeframe}</p>}
      </div>

      <div className="relative z-20 p-8">
        <button onClick={() => { setAutoScan(!autoScan); if(!autoScan) performAnalysis(); }}
          className={`w-full py-6 rounded-[2rem] font-black text-xs tracking-widest ${autoScan ? 'bg-rose-600/20 text-rose-500' : 'bg-cyan-400 text-black'}`}>
          {autoScan ? 'PARAR MENTOR' : 'ATIVAR MENTOR SPECTRAL'}
        </button>
      </div>
      <canvas ref={canvasRef} className="hidden" />
      {showFullDetails && lastResult && <AnalysisDisplay result={lastResult} onClose={() => setShowFullDetails(false)} />}
    </div>
  );
};

export default App;
