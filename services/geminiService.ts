
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { SimulationParams } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const explainSingularity = async (params: SimulationParams): Promise<string> => {
  const model = "gemini-2.5-flash";
  
  const prompt = `
    You are an expert physicist and computer graphics engineer specializing in Catastrophe Theory and Optics (Berry, Nye, Thom).
    
    The user is viewing a real-time WebGPU simulation of optical caustics.
    Current Configuration:
    - Catastrophe Type: ${params.type}
    - Distortion/Propagation Distance: ${params.distortion}
    - Control Parameter A: ${params.paramA}
    - Control Parameter B: ${params.paramB}
    
    Explain what visual features they should be seeing on the screen (e.g., diffractions fringes, singularity types, unfolding). 
    Explain the mathematical "Germ" function associated with this catastrophe.
    Keep it concise, engaging, and highly technical but accessible.
    Max 2 paragraphs.
  `;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });
    return response.text || "No explanation available.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error fetching explanation. Please check your API key.";
  }
};
