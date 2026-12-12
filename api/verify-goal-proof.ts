import { getFirestore } from "firebase-admin/firestore";
import { adminApp, guardApi } from "./_auth.js";
import { enforceRateLimit, type ApiRequest, type ApiResponse } from "./_geminiGrounding.js";

type ProofBody = {
  goalId?: string;
  goal?: { title?: string; category?: string; deadline?: string };
  proofText?: string;
  imageDataUrl?: string;
};

function parseModelJson(text: string) {
  const cleaned = text.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
  const start = cleaned.search(/[\[{]/);
  const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  if (start < 0 || end < start) throw new Error("AI returned no verification result.");
  return JSON.parse(cleaned.slice(start, end + 1)) as {
    approved?: boolean;
    confidence?: number;
    reason?: string;
    missingEvidence?: string[];
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "METHOD_NOT_ALLOWED" });
    return;
  }
  const user = await guardApi(req, res);
  if (!user) return;
  if (!(await enforceRateLimit(req, res, "verify-goal-proof", 8, 10 * 60_000, user.uid))) return;

  const body = (req.body ?? {}) as ProofBody;
  const goalId = String(body.goalId || "").trim();
  const proofText = String(body.proofText || "").trim().slice(0, 2000);
  const imageDataUrl = String(body.imageDataUrl || "");
  if (!goalId || (!proofText && !imageDataUrl)) {
    res.status(400).json({ error: "PROOF_REQUIRED", reason: "Provide written evidence or an image." });
    return;
  }
  if (imageDataUrl && (!imageDataUrl.startsWith("data:image/") || imageDataUrl.length > 900_000)) {
    res.status(400).json({ error: "INVALID_IMAGE", reason: "The image must be a supported image smaller than 650 KB after compression." });
    return;
  }

  try {
    const db = getFirestore(adminApp());
    const goalRef = db.doc(`users/${user.uid}/goals/${goalId}`);
    const goalSnap = await goalRef.get();
    if (!goalSnap.exists) {
      res.status(404).json({ error: "GOAL_NOT_FOUND", reason: "This goal no longer exists." });
      return;
    }
    const storedGoal = goalSnap.data() || {};
    if (Number(storedGoal.progress || 0) >= 100) {
      res.status(409).json({ error: "GOAL_ALREADY_COMPLETE", reason: "This goal is already complete." });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({ error: "MISSING_GEMINI_KEY", reason: "AI verification is not configured yet." });
      return;
    }
    const goalTitle = String(body.goal?.title || storedGoal.title || "Untitled goal");
    const prompt = `You verify evidence for a personal goal. Decide whether the evidence plausibly proves the goal was completed. Do not approve vague intentions, promises, unrelated images, or claims with no concrete outcome. Be fair to ordinary student and career goals. Return ONLY JSON: {"approved":boolean,"confidence":number between 0 and 1,"reason":string,"missingEvidence":string[]}. Goal: ${goalTitle}. Category: ${String(body.goal?.category || storedGoal.category || "General")}. Deadline: ${String(body.goal?.deadline || storedGoal.deadline || "not specified")}. Written evidence: ${proofText || "none"}`;
    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    if (imageDataUrl) {
      const match = imageDataUrl.match(/^data:(image\/[^;]+);base64,(.+)$/);
      if (match) parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
    }
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { temperature: 0.1 } }),
    });
    if (!response.ok) throw new Error("AI verification service is unavailable.");
    const json = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    const raw = json.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("\n") || "";
    const verdict = parseModelJson(raw);
    const approved = verdict.approved === true && Number(verdict.confidence || 0) >= 0.65;
    if (!approved) {
      res.status(200).json({ approved: false, reason: verdict.reason || "Add clearer evidence of the completed outcome.", missingEvidence: verdict.missingEvidence || [] });
      return;
    }

    const completedAt = new Date().toISOString();
    const completionProof = {
      status: "verified",
      verifiedBy: "goal-proof-ai",
      confidence: Math.min(1, Math.max(0, Number(verdict.confidence || 0))),
      reason: String(verdict.reason || "Evidence matched the goal.").slice(0, 500),
      text: proofText,
      imageDataUrl: imageDataUrl || null,
      verifiedAt: completedAt,
    };
    await goalRef.update({ progress: 100, completedAt, completionProof });
    res.status(200).json({ approved: true, completedAt, completionProof });
  } catch (err) {
    console.error("[verify-goal-proof]", err);
    res.status(502).json({ error: "VERIFICATION_FAILED", reason: "Could not verify the evidence. Please try again." });
  }
}
