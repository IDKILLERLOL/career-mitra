/**
 * Shared Gemini API helper for CareerMitra client pages (Learn, Goals).
 * Uses VITE_GEMINI_API_KEY from .env with automatic model fallback.
 */

export const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash"];

export function hasValidGeminiKey(key = import.meta.env.VITE_GEMINI_API_KEY) {
  const trimmed = String(key || "").trim();
  return Boolean(trimmed) && trimmed !== "PASTE_MY_KEY_HERE";
}

function parseJsonSafe(rawText) {
  const stripped = String(rawText || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(stripped);
  } catch {
    const start = stripped.indexOf("{");
    const end = stripped.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(stripped.slice(start, end + 1));
    }
    throw new Error("Could not extract valid JSON object from Gemini response.");
  }
}

export async function generateGeminiJson(prompt, { temperature = 0.3 } = {}) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!hasValidGeminiKey(apiKey)) {
    if (import.meta.env.DEV) {
      console.warn("[Gemini] VITE_GEMINI_API_KEY is missing or still a placeholder; falling back.");
    }
    return null;
  }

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

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        console.warn(`[Gemini] ${model} failed (${res.status}):`, errBody.slice(0, 300));
        continue;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        console.warn(`[Gemini] ${model} returned empty content candidate.`);
        continue;
      }

      const parsed = parseJsonSafe(rawText);
      if (import.meta.env.DEV) {
        console.info(`[Gemini] ${model} JSON response OK.`);
      }
      return { ...parsed, _model: model };
    } catch (err) {
      console.error(`[Gemini] ${model} request or JSON parse error:`, err);
      continue;
    }
  }
  return null;
}
