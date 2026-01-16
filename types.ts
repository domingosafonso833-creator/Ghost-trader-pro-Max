
export enum MarketSignal {
  BUY = 'COMPRAR',
  SELL = 'VENDER',
  NEUTRAL = 'AGUARDAR'
}

export enum RiskProfile {
  CONSERVATIVE = 'CONSERVADOR',
  MODERATE = 'MODERADO',
  AGGRESSIVE = 'AGGRESSIVE'
}

export type OperationTimeframe = 'M1' | 'M5' | 'M15' | 'H1';

export interface HistoryItem {
  id: string;
  time: string;
  signal: MarketSignal;
  pair: string;
  result?: 'WIN' | 'LOSS';
  probability: number;
  created_at?: string;
}

export interface TechnicalIndicator {
  name: string;
  value: string;
  trend: 'UP' | 'DOWN' | 'NEUTRAL';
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
  indicators: string[];
  detailedIndicators?: TechnicalIndicator[];
  marketHealth?: 'EXCELENTE' | 'ESTÁVEL' | 'PERIGOSO';
  noiseLevel?: 'BAIXO' | 'MÉDIO' | 'ALTO';
  marketSentiment?: number; 
  bankrollAdvice?: string;
  riskWarning?: string;
  accuracyGuidance: string; 
  bestTimeframe: string;    
  supportLevel: number;     
  resistanceLevel: number;  
  timingInstruction: string; 
  narrative: string;        
}
