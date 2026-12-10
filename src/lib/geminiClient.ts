import 'server-only';
import { GoogleGenAI } from '@google/genai';

/**
 * Gemini, used ONLY as a language layer.
 *
 * `generateGrounded` answers strictly from the DATA block in the prompt, with
 * Google Search OFF, temperature 0, thinking disabled, and JSON output. It
 * carries no outside knowledge into the product: the caller builds the data,
 * Gemini just phrases an answer over it and names the matching ISO3 codes.
 *
 * Throws an Error mentioning GEMINI_API_KEY when the key is unset so the route
 * can report an honest "not-configured" state instead of a fake answer.
 */

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not set');
    if (!client) client = new GoogleGenAI({ apiKey });
    return client;
}

export async function generateGrounded(prompt: string, system: string, temperature = 0): Promise<string> {
    const ai = getClient();
    const res = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            systemInstruction: system,
            temperature,
            // Gemini 2.5 spends "thinking" tokens against the output budget · for a
            // structured JSON task that can starve the answer to empty. Disable it.
            thinkingConfig: { thinkingBudget: 0 },
            maxOutputTokens: 4096,
            responseMimeType: 'application/json',
        },
    });
    return res.text ?? '';
}
