
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, RiskProfile } from "../types";

export const analyzeChart = async (imageBase64: string, risk: RiskProfile, bankroll: number): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `GHOST ENGINE 7.5: SPECTRAL SINGULARITY (PROFESSIONAL MODE).
  OBJECTIVE: High-precision technical analysis for binary options and scalping.
  
  CORE ANALYTICAL PRINCIPLES:
  1. PRICE ACTION: Identify Support/Resistance, Trendlines, and Rejection candles (Pinbars, Engulfing).
  2. SMC (Smart Money Concepts): Look for Order Blocks, Fair Value Gaps (FVG), and Liquidity Sweeps.
  3. CANDLESTICK PATTERNS: Confirm strength of Hammers, Shooting Stars, and Morning Stars.
  4. MARKET HEALTH: Detect 'Market Noise' (excessive wicks) and volatility.
  
  RESPONSE PROTOCOL:
  - If probability < 70%, suggest NEUTRAL (AGUARDAR).
  - Provide a clear 'Entry Point' based on the current visual candle.
  - Explanation must be professional, citing the logic (e.g., "Rejeição em zona de Order Block com FVG").
  - NoiseLevel "ALTO" must block high-risk aggressive signals.

  OUTPUT MUST BE VALID JSON.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: `SCAN REQUEST: Risk_Profile=${risk}, Bankroll=${bankroll}. Focus on Smart Money Concepts and Price Action rejection.` },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: imageBase64,
              },
            },
          ],
        },
      ],
      config: {
        systemInstruction,
        thinkingConfig: { thinkingBudget: 0 },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            signal: { type: Type.STRING, enum: ["COMPRAR", "VENDER", "AGUARDAR"] },
            brokerDetected: { type: Type.STRING },
            marketCondition: { type: Type.STRING },
            patternDetected: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            entryTime: { type: Type.STRING },
            explanation: { type: Type.STRING },
            dynamics: { type: Type.STRING },
            userAction: { type: Type.STRING },
            profitPath: { type: Type.STRING },
            probability: { type: Type.NUMBER },
            marketSentiment: { type: Type.NUMBER },
            volatility: { type: Type.NUMBER },
            signalStrength: { type: Type.NUMBER },
            strategy: { type: Type.STRING },
            marketHealth: { type: Type.STRING, enum: ["EXCELENTE", "ESTÁVEL", "PERIGOSO"] },
            noiseLevel: { type: Type.STRING, enum: ["BAIXO", "MÉDIO", "ALTO"] },
            bankrollAdvice: { type: Type.STRING },
            indicators: { type: Type.ARRAY, items: { type: Type.STRING } },
            riskWarning: { type: Type.STRING }
          },
          required: ["signal", "userAction", "probability", "marketHealth", "entryTime", "noiseLevel", "explanation"]
        },
      },
    });

    return JSON.parse(response.text || "{}") as AnalysisResult;
  } catch (error) {
    console.error("Spectral Engine Fault:", error);
    throw error;
  }
};
