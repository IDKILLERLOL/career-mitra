import { guardApi } from "./_auth.js";
import { enforceRateLimit, runGroundedGeminiJson, type ApiRequest, type ApiResponse } from "./_geminiGrounding.js";

type Roadmap = {
  start: { title: string; description: string };
  end: { title: string; description: string };
  paths: Array<{
    id: string;
    title: string;
    summary: string;
    focus: string;
    requiresLearning: boolean;
    difficulty: "easy" | "medium" | "hard";
    steps: Array<{
      id: string;
      title: string;
      description: string;
      difficulty: "easy" | "medium" | "hard";
      estimatedDays: number;
      requiresLearning: boolean;
      successCheck: string;
      resources: Array<{ title: string; url: string; searchQuery: string }>;
    }>;
  }>;
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "METHOD_NOT_ALLOWED" });
    return;
  }
  const user = await guardApi(req, res);
  if (!user) return;
  if (!(await enforceRateLimit(req, res, "generate-goal-roadmap", 10, 10 * 60_000, user.uid))) return;
  const body = (req.body ?? {}) as { title?: string; category?: string; deadline?: string; stage?: string };
  const title = String(body.title || "").trim().slice(0, 120);
  if (!title) {
    res.status(400).json({ error: "GOAL_TITLE_REQUIRED" });
    return;
  }
  const prompt = `Design a specialised, beginner-friendly roadmap for this exact personal goal: "${title}". Category: ${String(body.category || "General")}. Life stage: ${String(body.stage || "student")}. Deadline: ${String(body.deadline || "not specified")}. Return ONLY JSON matching this schema: {"start":{"title":string,"description":string},"end":{"title":string,"description":string},"paths":[{"id":string,"title":string,"summary":string,"focus":string,"difficulty":"easy"|"medium"|"hard","requiresLearning":boolean,"steps":[{"id":string,"title":string,"description":string,"difficulty":"easy"|"medium"|"hard","estimatedDays":number,"requiresLearning":boolean,"successCheck":string,"resources":[{"title":string,"url":string,"searchQuery":string}]}]}]}. Generate exactly 2 genuinely different routes for this goal. Both routes must be specialised to the exact wording and outcome: use its concrete nouns, domain, tools, audience, metric, or deliverable in route titles, focus, and every step. Do not use generic names or boilerplate such as "Define the outcome", "Practice consistently", "Review and improve", "Choose guidance", or "Follow the plan". For a beginner programming goal, explicitly name the language, official documentation, arrays, indexes, functions, debugging, and a small project when relevant; for other domains, name the actual concepts, websites, tools, forms, exercises, or deliverables required. Every step must tell the learner exactly what to open, learn, practise, build, or submit, with a measurable successCheck. Add 0–2 real official or high-quality resource URLs per step when relevant, plus a precise searchQuery if a URL is unavailable. Set requiresLearning true only when genuinely needed. Keep titles concise and do not include empty arrays.`;
  const result = await runGroundedGeminiJson<Roadmap>(prompt, process.env.GEMINI_API_KEY);
  if (!result.ok) {
    res.status(result.status).json({ error: result.code, message: result.message });
    return;
  }
  const roadmap = result.data;
  if (!roadmap?.start || !roadmap?.end || !Array.isArray(roadmap.paths) || roadmap.paths.length < 2) {
    res.status(502).json({ error: "INVALID_ROADMAP", message: "AI returned an incomplete roadmap." });
    return;
  }
  res.status(200).json({ roadmap: { ...roadmap, paths: roadmap.paths.slice(0, 3).map((path, pathIndex) => ({ ...path, id: path.id || `path-${pathIndex + 1}`, title: String(path.title || `Route ${pathIndex + 1}`).slice(0, 100), summary: String(path.summary || "").slice(0, 300), focus: String(path.focus || path.summary || "").slice(0, 240), requiresLearning: Boolean(path.requiresLearning), steps: Array.isArray(path.steps) ? path.steps.slice(0, 6).map((step, stepIndex) => ({ ...step, id: step.id || `${path.id || pathIndex + 1}-step-${stepIndex + 1}`, title: String(step.title || "Goal step").slice(0, 100), description: String(step.description || "").slice(0, 500), successCheck: String(step.successCheck || "Show evidence that this step is complete.").slice(0, 240), requiresLearning: Boolean(step.requiresLearning), resources: Array.isArray(step.resources) ? step.resources.slice(0, 2).map((resource) => ({ title: String(resource.title || "Open resource").slice(0, 100), url: String(resource.url || "").slice(0, 500), searchQuery: String(resource.searchQuery || "").slice(0, 160) })) : [] })) : [] })) } });
}
