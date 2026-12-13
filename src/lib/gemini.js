/**
 * Shared Gemini API helper for CareerMitra client pages (Learn, Goals).
 * Uses VITE_GEMINI_API_KEY from .env with automatic model fallback.
 */

export const GEMINI_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
  "gemini-3.5-flash-lite",
];

function supportsZeroThinking(model) {
  return !model.includes("lite");
}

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

export async function generateGeminiJson(
  prompt,
  { temperature = 0.3, maxOutputTokens = 3200, timeoutMs = 12000 } = {}
) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!hasValidGeminiKey(apiKey)) {
    if (import.meta.env.DEV) {
      console.warn("[Gemini] VITE_GEMINI_API_KEY is missing or still a placeholder; falling back.");
    }
    return null;
  }

  for (const model of GEMINI_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
    try {
      const generationConfig = {
        temperature,
        maxOutputTokens,
        responseMimeType: "application/json",
      };
      if (supportsZeroThinking(model)) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey.trim()
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig,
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
      const elapsedMs = Math.round(
        (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0
      );
      if (import.meta.env.DEV) {
        console.info(`[Gemini] ${model} JSON response OK in ${elapsedMs}ms.`);
      }
      return { ...parsed, _model: model, _latencyMs: elapsedMs };
    } catch (err) {
      if (err?.name === "AbortError") {
        console.warn(`[Gemini] ${model} timed out after ${timeoutMs}ms; trying next model.`);
      } else {
        console.error(`[Gemini] ${model} request or JSON parse error:`, err);
      }
      continue;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}
