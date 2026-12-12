import { guardApi } from './_auth.js';
import { enforceRateLimit, runGeminiJson, type ApiRequest, type ApiResponse } from './_geminiGrounding.js';

type Quiz = { questions: Array<{ topic: string; question: string; options: string[]; answer: number; explanation: string; skill: string }> };

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'METHOD_NOT_ALLOWED' }); return; }
  const user = await guardApi(req, res);
  if (!user) return;
  if (!(await enforceRateLimit(req, res, 'generate-syllabus-quiz', 12, 10 * 60_000, user.uid))) return;
  const body = (req.body ?? {}) as { topics?: Array<{ title?: string; description?: string }> };
  const topics = Array.isArray(body.topics) ? body.topics.slice(0, 20) : [];
  if (!topics.length) { res.status(400).json({ error: 'SYLLABUS_REQUIRED' }); return; }
  const prompt = `Create a quiz strictly from this syllabus topic list. Return ONLY JSON: {"questions":[{"topic":string,"question":string,"options":[string,string,string,string],"answer":number,"explanation":string,"skill":string}]}. Make 5 questions covering different topics, answer must be 0 to 3, explanations must teach the concept, and skill must be the specific skill earned when answered correctly. Do not ask about anything outside the syllabus. Topics: ${JSON.stringify(topics)}`;
  const result = await runGeminiJson<Quiz>([{ text: prompt }], process.env.GEMINI_API_KEY);
  if (!result.ok) { res.status(result.status).json({ error: result.code, message: result.message }); return; }
  if (!Array.isArray(result.data?.questions) || result.data.questions.length === 0) { res.status(502).json({ error: 'INVALID_SYLLABUS_QUIZ' }); return; }
  res.status(200).json({ quiz: { questions: result.data.questions.slice(0, 10).map((q) => ({ ...q, options: Array.isArray(q.options) ? q.options.slice(0, 4) : [], answer: Math.max(0, Math.min(3, Number(q.answer) || 0)) })) } });
}
