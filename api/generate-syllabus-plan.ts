import { guardApi } from './_auth.js';
import { enforceRateLimit, runGeminiJson, type ApiRequest, type ApiResponse } from './_geminiGrounding.js';

type Plan = { topics: Array<{ title: string; description: string; order: number; minutes: number; prerequisites: string[]; successCheck: string }> };

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'METHOD_NOT_ALLOWED' }); return; }
  const user = await guardApi(req, res);
  if (!user) return;
  if (!(await enforceRateLimit(req, res, 'generate-syllabus-plan', 8, 10 * 60_000, user.uid))) return;
  const body = (req.body ?? {}) as { text?: string; file?: { dataUrl?: string; mimeType?: string; name?: string } };
  const text = String(body.text || '').trim().slice(0, 30_000);
  const file = body.file;
  if (!text && !file?.dataUrl) { res.status(400).json({ error: 'SYLLABUS_REQUIRED' }); return; }
  if (file?.dataUrl && (!file.dataUrl.startsWith('data:') || file.dataUrl.length > 8_000_000)) { res.status(400).json({ error: 'FILE_TOO_LARGE' }); return; }
  const prompt = `Read this syllabus and create a complete beginner-friendly study plan. Return ONLY JSON: {"topics":[{"title":string,"description":string,"order":number,"minutes":number,"prerequisites":string[],"successCheck":string}]}. Preserve the syllabus coverage, order topics from foundations to advanced application, split broad chapters into learnable topics, and make every description tell the learner what to study or practise. Include a measurable successCheck for every topic. Do not invent unrelated topics. Syllabus filename: ${String(file?.name || 'pasted syllabus')}. ${text ? `Extracted syllabus text:\n${text}` : 'The syllabus is attached as a file.'}`;
  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (file?.dataUrl) {
    const match = file.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (match) parts.push({ inline_data: { mime_type: file.mimeType || match[1], data: match[2] } });
  }
  const result = await runGeminiJson<Plan>(parts, process.env.GEMINI_API_KEY);
  if (!result.ok) { res.status(result.status).json({ error: result.code, message: result.message }); return; }
  if (!Array.isArray(result.data?.topics) || result.data.topics.length === 0) { res.status(502).json({ error: 'INVALID_SYLLABUS_PLAN' }); return; }
  res.status(200).json({ plan: { topics: result.data.topics.slice(0, 50).map((topic, index) => ({ ...topic, order: index + 1, minutes: Math.max(10, Math.min(180, Number(topic.minutes) || 25)), prerequisites: Array.isArray(topic.prerequisites) ? topic.prerequisites.slice(0, 6) : [], successCheck: String(topic.successCheck || 'Explain the concept and complete one practice problem.').slice(0, 240) })) } });
}
