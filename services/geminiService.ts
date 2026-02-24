
import { GoogleGenAI, Type } from "@google/genai";
import { AppState } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getInventoryInsights = async (state: AppState) => {
  try {
    const prompt = `
      بصفتك خبير إدارة مخازن، قم بتحليل بيانات المخازن التالية وقدم تقريراً مختصراً بالعربية:
      المخازن: ${JSON.stringify(state.inventory)}
      العمليات الأخيرة: ${JSON.stringify(state.transactions.slice(-5))}
      
      المطلوب:
      1. تنبيهات حول نقص المخزون.
      2. نصيحة لتحسين الكفاءة.
      3. ملخص سريع للحالة العامة.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
      },
    });

    return response.text;
  } catch (error) {
    console.error("AI Insights Error:", error);
    return "عذراً، لا يمكن الحصول على تحليلات حالياً.";
  }
};
