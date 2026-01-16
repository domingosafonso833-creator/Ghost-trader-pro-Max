
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { AnalysisResult, RiskProfile, OperationTimeframe } from "../types";

export const analyzeChart = async (
  imageBase64: string, 
  risk: RiskProfile, 
  bankroll: number,
  timeframe: OperationTimeframe
): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const systemInstruction = `GHOST ENGINE 9.0: MENTOR OMNISCIENTE.
  Você é um trader profissional sênior operando via visão computacional.
  
  ESTRATÉGIAS POR TIMEFRAME:
  - M1: Scalping de Alta Frequência. Foco em exaustão e fluxo.
  - M5: Reversão e Pullbacks. Foco em Price Action e suportes.
  - M15+: Smart Money Concepts (SMC). Foco em Order Blocks e liquidez.
  
  MISSÃO:
  1. Identificar Suporte/Resistência (0-100 no eixo Y).
  2. Gerar NARRATIVA CONSTANTE: Explique o cenário atual e o PORQUÊ do que vai acontecer.
  3. TIMING: Diga exatamente quando clicar (ex: "venda logo após o fechamento desta vela").
  
  Retorne apenas JSON.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: `ANÁLISE_REALTIME: Timeframe=${timeframe}, Risco=${risk}, Banca=${bankroll}.` },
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
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            signal: { type: Type.STRING, enum: ["COMPRAR", "VENDER", "AGUARDAR"] },
            strategy: { type: Type.STRING },
            patternDetected: { type: Type.STRING },
            probability: { type: Type.NUMBER },
            narrative: { type: Type.STRING },
            timingInstruction: { type: Type.STRING },
            supportLevel: { type: Type.NUMBER },
            resistanceLevel: { type: Type.NUMBER },
            accuracyGuidance: { type: Type.STRING },
            bestTimeframe: { type: Type.STRING },
            brokerDetected: { type: Type.STRING },
            explanation: { type: Type.STRING },
            userAction: { type: Type.STRING }
          },
          required: ["signal", "probability", "narrative", "timingInstruction", "supportLevel", "resistanceLevel", "strategy"]
        },
      },
    });

    return JSON.parse(response.text || "{}") as AnalysisResult;
  } catch (error) {
    console.error("Erro no motor:", error);
    throw error;
  }
};

export const generateVoiceExplanation = async (text: string): Promise<string | undefined> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Voz de mentor trader profissional, calmo e focado: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    return undefined;
  }
};
