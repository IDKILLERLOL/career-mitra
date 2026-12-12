import { getFirestore } from "firebase-admin/firestore";
import { adminApp, guardApi } from "./_auth.js";
import { enforceRateLimit, runGroundedGeminiJson, type ApiRequest, type ApiResponse } from "./_geminiGrounding.js";

type MonitorResult = {
  status: "on_track" | "at_risk" | "stalled";
  summary: string;
  nextAction: string;
  courseRecommendations: Array<{ title: string; reason: string; searchTerms: string[] }>;
  opportunityRecommendations: Array<{ title: string; reason: string; searchTerms: string[] }>;
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") { res.status(405).json({ error: "METHOD_NOT_ALLOWED" }); return; }
  const user = await guardApi(req, res);
  if (!user) return;
  if (!(await enforceRateLimit(req, res, "monitor-goal-progress", 20, 10 * 60_000, user.uid))) return;
  const body = (req.body ?? {}) as { goalId?: string; title?: string; category?: string; progress?: number; deadline?: string; roadmap?: unknown };
  const title = String(body.title || "").trim().slice(0, 120);
  const progress = Math.max(0, Math.min(99, Number(body.progress) || 0));
  if (!title) { res.status(400).json({ error: "GOAL_REQUIRED" }); return; }
  const prompt = `Monitor this goal and recommend useful next resources. Return ONLY JSON matching {"status":"on_track"|"at_risk"|"stalled","summary":string,"nextAction":string,"courseRecommendations":[{"title":string,"reason":string,"searchTerms":string[]}],"opportunityRecommendations":[{"title":string,"reason":string,"searchTerms":string[]}]}. Goal: ${title}. Category: ${String(body.category || "General")}. Progress: ${progress}%. Deadline: ${String(body.deadline || "not specified")}. Roadmap exists: ${Boolean(body.roadmap)}. Return at most 3 course recommendations and 3 opportunity recommendations. Recommendations must be relevant and specific, not generic motivation.`;
  const result = await runGroundedGeminiJson<MonitorResult>(prompt, process.env.GEMINI_API_KEY);
  if (!result.ok) { res.status(result.status).json({ error: result.code, message: result.message }); return; }
  const monitor = result.data;
  if (!monitor?.status || !monitor.nextAction) { res.status(502).json({ error: "INVALID_MONITOR_RESULT" }); return; }
  if (body.goalId) {
    try {
      await getFirestore(adminApp()).doc(`users/${user.uid}/goals/${body.goalId}`).update({ aiMonitor: { ...monitor, updatedAt: new Date().toISOString() } });
    } catch (err) { console.error("[monitor-goal-progress] persist", err); }
  }
  res.status(200).json({ monitor });
}
