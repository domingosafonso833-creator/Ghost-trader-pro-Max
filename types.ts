
export enum MarketSignal {
  BUY = 'COMPRAR',
  SELL = 'VENDER',
  NEUTRAL = 'AGUARDAR'
}

export enum RiskProfile {
  CONSERVATIVE = 'CONSERVADOR',
  MODERATE = 'MODERADO',
  AGGRESSIVE = 'AGRESSIVO'
}

export interface HistoryItem {
  id: string;
  time: string;
  signal: MarketSignal;
  pair: string;
  result?: 'WIN' | 'LOSS';
  probability: number;
  created_at?: string;
}

export interface AnalysisResult {
  signal: MarketSignal;
  brokerDetected: string;
  patternDetected: string;
  confidence: number;
  entryTime: string;
  explanation: string;
  dynamics: string;
  userAction: string;
  profitPath: string;
  probability: number;
  strategy: string;
  bestOps: string;
  indicators: string[];
  riskWarning?: string;
  bankrollAdvice?: string;
  marketCondition?: 'TENDÊNCIA' | 'LATERAL' | 'CAÓTICO';
  marketSentiment?: number; 
  volatility?: number; 
  signalStrength?: number;
  marketHealth?: 'EXCELENTE' | 'ESTÁVEL' | 'PERIGOSO';
  noiseLevel?: 'BAIXO' | 'MÉDIO' | 'ALTO';
}

export interface MarketSession {
  name: string;
  isOpen: boolean;
  color: string;
}
