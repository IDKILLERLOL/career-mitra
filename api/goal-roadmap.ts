import {
  enforceRateLimit,
  runGeminiJson,
  type ApiRequest,
  type ApiResponse,
} from './_geminiGrounding.js';
import { guardApi } from './_auth.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST' });
      return;
    }

    const user = await guardApi(req, res);
    if (!user) return;
    if (!(await enforceRateLimit(req, res, 'goal-roadmap', 25, 60_000, user.uid))) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = String(body.title || '').trim().slice(0, 160);
    const category = String(body.category || 'Learning');
    const skillLevel = String(body.skillLevel || 'Beginner');
    const currentContext = String(body.currentContext || '').trim().slice(0, 400);
    const deadline = String(body.deadline || '').trim();
    const stage = String(body.stage || 'student');
    const existingSkills = Array.isArray(body.existingSkills)
      ? body.existingSkills.slice(0, 20).join(', ')
      : '';

    if (!title) {
      res.status(400).json({ error: 'MISSING_GOAL', message: 'Goal title is required.' });
      return;
    }

    const prompt = `You are CareerMitra's expert goal strategist and curriculum designer.
Design a concrete, logical, personalised roadmap for this exact goal:
- Goal: "${title}"
- Category: ${category}
- Current skill level: ${skillLevel}
- User life stage: ${stage}
- Existing skills: ${existingSkills || 'none listed'}
- Current knowledge/context: "${currentContext || 'none provided'}"
- Target deadline: ${deadline || 'flexible'}

STRICTLY FORBIDDEN generic steps (never output anything like):
- "Define your outcome"
- "Practice consistently"
- "Review and improve"
- "Follow your plan"
- "Break into 25-minute sessions"

Return ONLY a valid JSON object:
{
  "overview": string (1-2 sentences explaining the personalized strategy for this goal & skill level),
  "prerequisitesIntro": string (why the prerequisite concepts below must be learned BEFORE tackling "${title}"),
  "prerequisites": [
    {
      "concept": string,
      "whyNeeded": string,
      "alreadyCovered": boolean,
      "resourceTitle": string,
      "resourceUrl": string (real https:// URL)
    }
  ],
  "milestones": [
    {
      "phase": string (e.g. "Phase 1 · Prerequisites" or "Phase 2 · Core Mechanics"),
      "title": string (specific to "${title}"),
      "whyThisOrder": string,
      "measurableOutcome": string (clear observable check proving completion),
      "tasks": [
        {
          "title": string (concrete actionable task, beginner-friendly if Beginner),
          "exercise": string (specific hands-on activity or problem),
          "resourceTitle": string,
          "resourceUrl": string (real https:// URL)
        }
      ]
    }
  ],
  "tip": string (specific faster/cheaper tactic tailored to "${title}")
}

Requirements:
- Include 3 to 5 logical milestones ordered from missing prerequisites -> fundamentals -> hands-on practice -> advanced application.
- Each milestone must have 2 to 4 concrete tasks with real specific resources (MDN, Khan Academy, GeeksforGeeks, LeetCode, Coursera, Zerodha Varsity, NHS/CDC, official docs, etc.) and hands-on exercises.`;

    const result = await runGeminiJson<Record<string, unknown>>(prompt, process.env.GEMINI_API_KEY, {
      useSearch: true,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.code, message: result.message });
      return;
    }

    res.status(200).json({ source: 'ai', roadmap: result.data });
  } catch (err) {
    console.error('[goal-roadmap] unhandled error:', err);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: err instanceof Error ? err.message : 'Could not generate roadmap.',
    });
  }
}
