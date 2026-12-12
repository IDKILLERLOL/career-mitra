/**
 * Shared Gemini API helper for CareerMitra client pages (Learn, Goals).
 * Uses VITE_GEMINI_API_KEY from .env with automatic model fallback.
 */

export const GEMINI_MODELS = ["gemini-3.5-flash", "gemini-2.5-flash"];

export function hasValidGeminiKey(key = import.meta.env.VITE_GEMINI_API_KEY) {
  const trimmed = String(key || "").trim();
  return Boolean(trimmed) && trimmed !== "PASTE_MY_KEY_HERE";
}

export async function generateGeminiJson(prompt, { temperature = 0.3 } = {}) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!hasValidGeminiKey(apiKey)) return null;

  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey.trim()
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature,
              responseMimeType: "application/json",
            },
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;
      const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      return { ...parsed, _model: model };
    } catch {
      continue;
    }
  }
  return null;
}
