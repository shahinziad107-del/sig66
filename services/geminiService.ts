import { GoogleGenAI } from "@google/genai";
import { Message, Role } from "../types";

// Initialize the client
// NOTE: In a real deployment, use a proxy or server-side call to hide the key.
// For this demo environment, we assume process.env.API_KEY is injected.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const streamResponse = async (
  history: Message[],
  newMessage: string,
  onChunk: (text: string) => void
): Promise<string> => {
  try {
    // Filter and format history for the API
    // We map our internal Message type to the API's expected format
    // The API expects 'user' and 'model' roles, which matches our enum
    // but we need to ensure we only send text parts.
    
    // Using gemini-2.5-flash as requested for standard chat tasks
    const modelId = 'gemini-2.5-flash';

    const chat = ai.chats.create({
      model: modelId,
      config: {
        temperature: 0.7,
        systemInstruction: "You are Nova, a helpful, intelligent, and concise AI assistant. Respond using Markdown formatting for code, lists, and emphasis.",
      },
      history: history.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.content }]
      }))
    });

    const result = await chat.sendMessageStream({
        message: newMessage
    });

    let fullText = "";

    for await (const chunk of result) {
      const chunkText = chunk.text;
      if (chunkText) {
        fullText += chunkText;
        onChunk(chunkText);
      }
    }

    return fullText;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};