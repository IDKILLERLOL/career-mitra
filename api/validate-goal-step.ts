import { guardApi } from "./_auth.js";
import { enforceRateLimit, runGroundedGeminiJson, type ApiRequest, type ApiResponse } from "./_geminiGrounding.js";

type StepValidation = {
  verdict: "correct" | "needs_changes" | "incorrect";
  confidence: number;
  rationale: string;
  correction: string;
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "METHOD_NOT_ALLOWED" });
    return;
  }
  const user = await guardApi(req, res);
  if (!user) return;
  if (!(await enforceRateLimit(req, res, "validate-goal-step", 30, 10 * 60_000, user.uid))) return;

  const body = (req.body ?? {}) as {
    goalTitle?: string;
    goalCategory?: string;
    pathTitle?: string;
    step?: { title?: string; description?: string };
  };
  const goalTitle = String(body.goalTitle || "").trim().slice(0, 120);
  const pathTitle = String(body.pathTitle || "").trim().slice(0, 120);
  const stepTitle = String(body.step?.title || "").trim().slice(0, 120);
  const stepDescription = String(body.step?.description || "").trim().slice(0, 500);
  if (!goalTitle || !stepTitle) {
    res.status(400).json({ error: "STEP_REQUIRED" });
    return;
  }

  const prompt = `Validate whether this roadmap step is a correct, useful, and logically ordered step toward the stated goal. Goal: "${goalTitle}". Category: "${String(body.goalCategory || "General")}". Path: "${pathTitle}". Step title: "${stepTitle}". Step description: "${stepDescription}". Return ONLY JSON matching {"verdict":"correct"|"needs_changes"|"incorrect","confidence":number between 0 and 1,"rationale":string,"correction":string}. Mark correct when it is actionable and appropriate. Mark needs_changes when the idea is useful but vague, misplaced, or missing a measurable condition. Mark incorrect when it does not help the goal or is unsafe. Keep rationale and correction concise.`;
  const result = await runGroundedGeminiJson<StepValidation>(prompt, process.env.GEMINI_API_KEY);
  if (!result.ok) {
    res.status(result.status).json({ error: result.code, message: result.message });
    return;
  }
  const validation = result.data;
  if (!validation || !["correct", "needs_changes", "incorrect"].includes(validation.verdict)) {
    res.status(502).json({ error: "INVALID_STEP_VALIDATION", message: "AI returned an invalid validation result." });
    return;
  }
  res.status(200).json({ validation });
}
