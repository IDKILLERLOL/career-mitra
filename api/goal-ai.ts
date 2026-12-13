import { getFirestore } from "firebase-admin/firestore";
import { adminApp, guardApi } from "./_auth.js";
import { enforceRateLimit, runGeminiJson, runGroundedGeminiJson, type ApiRequest, type ApiResponse } from "./_geminiGrounding.js";

type Roadmap = {
  start: { title: string; description: string };
  end: { title: string; description: string };
  paths: Array<Record<string, unknown>>;
};

type MonitorResult = {
  status: "on_track" | "at_risk" | "stalled";
  summary: string;
  nextAction: string;
  courseRecommendations: Array<{ title: string; reason: string; searchTerms: string[] }>;
  opportunityRecommendations: Array<{ title: string; reason: string; searchTerms: string[] }>;
};

type StepValidation = {
  verdict: "correct" | "needs_changes" | "incorrect";
  confidence: number;
  rationale: string;
  correction: string;
};

function actionOf(req: ApiRequest) {
  const raw = req.query?.action;
  return Array.isArray(raw) ? raw[0] : String(raw || "");
}

async function roadmap(req: ApiRequest, res: ApiResponse, uid: string) {
  if (!(await enforceRateLimit(req, res, "generate-goal-roadmap", 10, 10 * 60_000, uid))) return;
  const body = (req.body ?? {}) as { title?: string; category?: string; deadline?: string; stage?: string };
  const title = String(body.title || "").trim().slice(0, 120);
  if (!title) { res.status(400).json({ error: "GOAL_TITLE_REQUIRED" }); return; }
  const prompt = `Use Google Search grounding to research and design a specialised, beginner-friendly roadmap for this exact personal goal: "${title}". Category: ${String(body.category || "General")}. Life stage: ${String(body.stage || "student")}. Deadline: ${String(body.deadline || "not specified")}. Return ONLY JSON matching this schema: {"start":{"title":string,"description":string},"end":{"title":string,"description":string},"paths":[{"id":string,"title":string,"summary":string,"focus":string,"difficulty":"easy"|"medium"|"hard","requiresLearning":boolean,"steps":[{"id":string,"title":string,"description":string,"difficulty":"easy"|"medium"|"hard","estimatedDays":number,"requiresLearning":boolean,"isCritical":boolean,"successCheck":string,"resources":[{"title":string,"url":string,"searchQuery":string}]}]}]}. Research ALL real-world feasible paths and required qualifications from official sources (for example: becoming an engineer may require JEE Main/Advanced -> B.Tech, State CET -> engineering college, or Diploma -> lateral-entry B.Tech; becoming a doctor requires NEET-UG -> MBBS -> internship/licensing). Mark mandatory degree, entrance exam, or licensing steps with isCritical true. Only output 1 route for a single focused skill; output 2 or 3 routes whenever multiple real-world paths exist. Do not invent requirements, websites, exams, timelines, or links: use grounded search results and prefer official government, regulator, university, exam, or documentation sources. Use the goal's concrete nouns, domain, tools, audience, metric, or deliverable in every route and step. Avoid generic names such as Define the outcome, Practice consistently, Review and improve, Choose guidance, or Follow the plan. For programming goals, name the exact language, official documentation, arrays, indexes, functions, debugging, and a small project when relevant. For other domains, name the actual concepts, websites, tools, forms, exercises, or deliverables. Every step must state exactly what to open, learn, practise, build, or submit, with a measurable successCheck. Add 0–2 high-quality resource URLs per step only when supported by grounded results, plus a precise searchQuery when needed. Set requiresLearning only when genuinely needed.`;
  const result = await runGroundedGeminiJson<Roadmap>(prompt, process.env.GEMINI_API_KEY);
  if (!result.ok) { res.status(result.status).json({ error: result.code, message: result.message }); return; }
  if (!result.groundingUrls.length) { res.status(502).json({ error: "NO_GROUNDED_SOURCES", message: "Gemini did not return verifiable web sources for this roadmap." }); return; }
  if (!result.data?.start || !result.data?.end || !Array.isArray(result.data.paths) || result.data.paths.length < 1) { res.status(502).json({ error: "INVALID_ROADMAP", message: "AI returned an incomplete roadmap." }); return; }
  res.status(200).json({ roadmap: { ...result.data, sources: result.groundingUrls.slice(0, 8), paths: result.data.paths.slice(0, 3).map((path, pathIndex) => ({ ...path, id: String(path.id || `path-${pathIndex + 1}`), title: String(path.title || `Route ${pathIndex + 1}`).slice(0, 100), summary: String(path.summary || "").slice(0, 300), focus: String(path.focus || path.summary || "").slice(0, 240), requiresLearning: Boolean(path.requiresLearning), steps: Array.isArray(path.steps) ? path.steps.slice(0, 6).map((step, stepIndex) => ({ ...step, id: String(step.id || `step-${stepIndex + 1}`), title: String(step.title || "Goal step").slice(0, 100), description: String(step.description || "").slice(0, 500), successCheck: String(step.successCheck || "Show evidence that this step is complete.").slice(0, 240), requiresLearning: Boolean(step.requiresLearning), resources: Array.isArray(step.resources) ? step.resources.slice(0, 2) : [] })) : [] })) } });
}

async function monitor(req: ApiRequest, res: ApiResponse, uid: string) {
  if (!(await enforceRateLimit(req, res, "monitor-goal-progress", 20, 10 * 60_000, uid))) return;
  const body = (req.body ?? {}) as { goalId?: string; title?: string; category?: string; progress?: number; deadline?: string; roadmap?: unknown };
  const title = String(body.title || "").trim().slice(0, 120);
  const progress = Math.max(0, Math.min(99, Number(body.progress) || 0));
  if (!title) { res.status(400).json({ error: "GOAL_REQUIRED" }); return; }
  const prompt = `Monitor this goal and recommend useful next resources. Return ONLY JSON matching {"status":"on_track"|"at_risk"|"stalled","summary":string,"nextAction":string,"courseRecommendations":[{"title":string,"reason":string,"searchTerms":string[]}],"opportunityRecommendations":[{"title":string,"reason":string,"searchTerms":string[]}]}. Goal: ${title}. Category: ${String(body.category || "General")}. Progress: ${progress}%. Deadline: ${String(body.deadline || "not specified")}. Roadmap exists: ${Boolean(body.roadmap)}. Return at most 3 course recommendations and 3 opportunity recommendations. Recommendations must be specific to the goal.`;
  const result = await runGroundedGeminiJson<MonitorResult>(prompt, process.env.GEMINI_API_KEY);
  if (!result.ok) { res.status(result.status).json({ error: result.code, message: result.message }); return; }
  if (!result.data?.status || !result.data.nextAction) { res.status(502).json({ error: "INVALID_MONITOR_RESULT" }); return; }
  if (body.goalId) {
    try { await getFirestore(adminApp()).doc(`users/${uid}/goals/${body.goalId}`).update({ aiMonitor: { ...result.data, updatedAt: new Date().toISOString() } }); } catch (error) { console.error("[goal-ai] monitor persist", error); }
  }
  res.status(200).json({ monitor: result.data });
}

async function validateStep(req: ApiRequest, res: ApiResponse, uid: string) {
  if (!(await enforceRateLimit(req, res, "validate-goal-step", 30, 10 * 60_000, uid))) return;
  const body = (req.body ?? {}) as { goalTitle?: string; goalCategory?: string; pathTitle?: string; step?: { title?: string; description?: string } };
  const goalTitle = String(body.goalTitle || "").trim().slice(0, 120);
  const pathTitle = String(body.pathTitle || "").trim().slice(0, 120);
  const stepTitle = String(body.step?.title || "").trim().slice(0, 120);
  const stepDescription = String(body.step?.description || "").trim().slice(0, 500);
  if (!goalTitle || !stepTitle) { res.status(400).json({ error: "STEP_REQUIRED" }); return; }
  const prompt = `Validate whether this roadmap step is correct, useful, logically ordered, and beginner-friendly, and suggest how much goal progress (%) completing it should add. Goal: "${goalTitle}". Category: "${String(body.goalCategory || "General")}". Path: "${pathTitle}". Step: "${stepTitle}" — ${stepDescription}. Return ONLY JSON matching {"verdict":"correct"|"needs_changes"|"incorrect","confidence":number,"rationale":string,"correction":string,"suggestedProgress":number}. Mark correct only when actionable and appropriate; needs_changes when useful but vague or missing a measurable condition; incorrect when unrelated or unsafe. Set suggestedProgress to an integer between 5 and 40 (0 if incorrect) reflecting this step's weight toward the goal.`;
  const result = await runGroundedGeminiJson<StepValidation & { suggestedProgress?: number }>(prompt, process.env.GEMINI_API_KEY);
  if (!result.ok) { res.status(result.status).json({ error: result.code, message: result.message }); return; }
  if (!result.data || !["correct", "needs_changes", "incorrect"].includes(result.data.verdict)) { res.status(502).json({ error: "INVALID_STEP_VALIDATION" }); return; }
  const suggestedProgress = result.data.verdict === "incorrect" ? 0 : Math.max(5, Math.min(40, Math.round(Number(result.data.suggestedProgress) || 15)));
  res.status(200).json({ validation: { ...result.data, suggestedProgress } });
}

async function pathways(req: ApiRequest, res: ApiResponse, uid: string) {
  if (!(await enforceRateLimit(req, res, "goal-pathways", 30, 10 * 60_000, uid))) return;
  const body = (req.body ?? {}) as {
    title?: string;
    category?: string;
    deadline?: string;
    stage?: string;
    skillLevel?: string;
    currentContext?: string;
  };
  const title = String(body.title || "").trim().slice(0, 160);
  if (!title) { res.status(400).json({ error: "GOAL_TITLE_REQUIRED" }); return; }
  const prompt = `Evaluate if this user goal has 2 or more meaningfully distinct strategies, tracks, or entry routes in an Indian context.
Goal: "${title}" | Category: "${String(body.category || "Learning")}" | Life Stage: "${String(body.stage || "student")}" | Skill Level: "${String(body.skillLevel || "Beginner")}" | Context: "${String(body.currentContext || "None").slice(0, 240)}" | Deadline: "${String(body.deadline || "flexible")}"

Rules:
- Set needsClarification=true ONLY when the goal is broad/ambiguous and has fundamentally different strategic tracks, instruments, or credentials in India (e.g. "Become an Engineer", "Get Fit", "Learn Coding", "Start Investing", "Prepare for Civil Services", "Learn full-stack development").
- Set needsClarification=false when the goal names a specific single activity, daily habit/challenge, exact exam+subject, or exact financial product (e.g. "Score 90% in CBSE Class 12 Maths", "Save ₹10,000/month in a Recurring Deposit", "Complete 30 days of Surya Namaskar"). Do NOT invent artificial location/app choices like "Studio vs App vs Solo" for a specific single habit.
- When needsClarification=true, provide 3-4 genuinely distinct, realistic options tailored to this exact goal in India.
- When needsClarification=false, return options: [].

Return ONLY valid JSON (no markdown):
{
  "trackCheck": "1 short phrase explaining whether the goal is already single-track or multi-track",
  "needsClarification": true or false,
  "question": "Concise 1-sentence question asking which route fits their background and timeline best (empty string if false).",
  "options": [
    {
      "id": "opt-1",
      "title": "Clear short route name",
      "subtitle": "1-line comparison of timeline, prerequisites, and best fit."
    }
  ]
}`;
  const result = await runGeminiJson<{
    needsClarification?: boolean;
    question?: string;
    options?: Array<{ id?: string; title?: string; subtitle?: string }>;
  }>(prompt, process.env.GEMINI_API_KEY, { useSearch: false });
  if (!result.ok) { res.status(result.status).json({ error: result.code, message: result.message }); return; }
  const options = Array.isArray(result.data?.options)
    ? result.data.options
        .map((opt, idx) => ({
          id: String(opt?.id || `opt-${idx + 1}`),
          title: String(opt?.title || "").trim(),
          subtitle: String(opt?.subtitle || "").trim(),
        }))
        .filter((opt) => opt.title)
        .slice(0, 4)
    : [];
  const needsClarification = Boolean(result.data?.needsClarification) && options.length >= 2;
  res.status(200).json({
    needsClarification,
    question: needsClarification
      ? String(result.data?.question || "Which pathway fits your background and timeline best?").trim()
      : "",
    options: needsClarification ? options : [],
  });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") { res.status(405).json({ error: "METHOD_NOT_ALLOWED" }); return; }
  const user = await guardApi(req, res);
  if (!user) return;
  const action = actionOf(req);
  if (action === "pathways") return pathways(req, res, user.uid);
  if (action === "roadmap") return roadmap(req, res, user.uid);
  if (action === "monitor") return monitor(req, res, user.uid);
  if (action === "validate-step") return validateStep(req, res, user.uid);
  res.status(400).json({ error: "UNKNOWN_GOAL_AI_ACTION" });
}
