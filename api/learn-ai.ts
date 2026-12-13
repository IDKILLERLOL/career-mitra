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
    if (!(await enforceRateLimit(req, res, 'learn-ai', 30, 60_000, user.uid))) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const action = String(body.action || '');
    const apiKey = process.env.GEMINI_API_KEY;

    if (action === 'parse-syllabus') {
      const syllabusText = String(body.syllabusText || '').trim().slice(0, 18000);
      const examDate = String(body.examDate || '').trim();
      const dailyMinutes = Number(body.dailyMinutes) || 60;
      const stage = String(body.stage || 'student');
      const focusNote = String(body.focusNote || '').trim();

      if (!syllabusText) {
        res.status(400).json({ error: 'MISSING_SYLLABUS', message: 'Provide syllabus content.' });
        return;
      }

      const today = new Date().toISOString().slice(0, 10);
      const prompt = `You are CareerMitra's personalised syllabus learning architect.
Today: ${today}. User stage: ${stage}. Exam/target date: ${examDate || 'flexible'}. Daily study budget: ${dailyMinutes} minutes/day. User note: "${focusNote || 'none'}".

Read the ENTIRE syllabus below carefully and produce ONLY a valid JSON object with:
1. "roadmapSummary": string (concise overview of subjects, duration, and strategy)
2. "subjects": [{ "name": string, "chapters": [{ "name": string, "topicTitles": string[] }] }]
3. "topics": [{
   "order": number,
   "subject": string,
   "chapter": string,
   "title": string,
   "subtopics": string[],
   "prerequisites": string[],
   "difficulty": "Easy"|"Medium"|"Hard",
   "estimatedMinutes": number,
   "lessonSummary": string,
   "keyPoints": string[],
   "analogy": string,
   "recommendedCourses": [{ "title": string, "provider": string, "url": string, "free": boolean, "reason": string }],
   "recommendedVideos": [{ "title": string, "channel": string, "url": string, "duration": string, "focus": string }]
}]
4. "dailyPlan": [{
   "day": number,
   "date": "YYYY-MM-DD",
   "totalMinutes": number,
   "tasks": [{
     "topicTitle": string,
     "subject": string,
     "chapter": string,
     "taskTitle": string,
     "minutes": number,
     "difficulty": "Easy"|"Medium"|"Hard",
     "isRevision": false
   }]
}]

Rules:
- Extract ALL subjects, chapters, topics, and subtopics from the user's syllabus. Do NOT invent unrelated topics.
- Order topics logically with prerequisites before dependent topics.
- Keep each day's totalMinutes <= ${dailyMinutes} (unless one topic minimally exceeds it) and respect exam date ${examDate || 'within 14-21 days'}.
- Recommend REAL, relevant external courses (NPTEL, MIT OCW, Coursera, Khan Academy, freeCodeCamp, MDN, SWAYAM, etc.) and real concept-explanation video topics/YouTube links for each topic.

SYLLABUS:
"""
${syllabusText}
"""`;

      const result = await runGeminiJson<Record<string, unknown>>(prompt, apiKey, { useSearch: true });
      if (!result.ok) {
        res.status(result.status).json({ error: result.code, message: result.message });
        return;
      }
      res.status(200).json({ source: 'ai', ...result.data });
      return;
    }

    if (action === 'generate-quiz') {
      const topics = Array.isArray(body.topics) ? body.topics.slice(0, 40) : [];
      const quizHistory = Array.isArray(body.quizHistory) ? body.quizHistory.slice(0, 10) : [];
      const count = Math.min(10, Math.max(3, Number(body.count) || 6));

      if (!topics.length) {
        res.status(400).json({ error: 'NO_TOPICS', message: 'Upload or add syllabus topics first.' });
        return;
      }

      const prompt = `You are CareerMitra's adaptive syllabus quiz engine.
Generate EXACTLY ${count} quiz questions STRICTLY from the user's syllabus topics below.
NEVER ask questions about topics not present in the syllabus below.
CRITICAL OPTION LENGTH RULE: For every multiple-choice question, all 4 options MUST be roughly equal in word count and character length (do NOT make the correct answer noticeably longer or more detailed than the distractors).
Where applicable, include 1-2 short typing-based questions (questionType: "typing", with expectedAnswer) or diagram/visual-trace questions (questionType: "diagram", with diagramPrompt).

Prioritize testing topics the user is likely NOT to know yet using these signals:
- Topics with needsRevision=true or incorrectCount > 0 (weakest — prioritize!)
- Topics with difficulty="Hard"
- Topics with status="Not Started" (unexplored)
- Topics with status="In Progress"
Include a mix of Easy, Medium, and Hard questions, emphasizing weak and unexplored areas.

Syllabus topics JSON:
${JSON.stringify(topics)}

Recent quiz history JSON:
${JSON.stringify(quizHistory)}

Return ONLY a JSON array of ${count} objects:
[{
  "topicId": string,
  "topicTitle": string,
  "subject": string,
  "chapter": string,
  "difficulty": "Easy"|"Medium"|"Hard",
  "targetReason": string,
  "question": string,
  "options": [string, string, string, string],
  "correctIndex": 0|1|2|3,
  "explanation": string (1-2 concise sentences explaining why the answer is right)
}]`;

      const result = await runGeminiJson<unknown[]>(prompt, apiKey);
      if (!result.ok) {
        res.status(result.status).json({ error: result.code, message: result.message });
        return;
      }
      res.status(200).json({ source: 'ai', questions: result.data });
      return;
    }

    if (action === 'topic-doubt') {
      const topic = body.topic ?? {};
      const question = String(body.question || '').trim().slice(0, 1000);
      if (!question) {
        res.status(400).json({ error: 'MISSING_QUESTION', message: 'Ask a question.' });
        return;
      }
      const prompt = `Answer this student doubt clearly, accurately, and concisely in the context of their syllabus topic.
Topic: ${JSON.stringify(topic)}
Doubt: "${question}"
Return ONLY JSON: { "answer": string }`;

      const result = await runGeminiJson<{ answer: string }>(prompt, apiKey);
      if (!result.ok) {
        res.status(result.status).json({ error: result.code, message: result.message });
        return;
      }
      res.status(200).json({ source: 'ai', answer: result.data.answer });
      return;
    }

    if (action === 'explore') {
      const question = String(body.question || '').trim().slice(0, 500);
      const stageLabel = String(body.stage || 'student').trim().slice(0, 40);
      if (!question) {
        res.status(400).json({ error: 'MISSING_QUESTION', message: 'Enter a question.' });
        return;
      }
      const wikiSearchUrl = `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(question)}`;
      const prompt = `You are CareerMitra's expert tutor and knowledge engine. Answer the user's question directly, accurately, and thoroughly for a "${stageLabel}" life stage learner (use relatable Indian/global context where natural).
Question: "${question}"

Rules:
- Give a direct, factual, comprehensive answer — never vague filler.
- Adapt vocabulary and depth appropriately for life stage "${stageLabel}".
- Include concrete real-world examples and crisp, memorable key takeaways.
- Return ONLY valid JSON (no markdown fences):
{
  "title": "Concise, clear title",
  "domain": "Subject domain (e.g., Artificial Intelligence, Personal Finance, Computer Science, Biography & Media)",
  "eli5": "Clear 3-4 sentence plain-English explanation with an everyday analogy tailored to ${stageLabel}.",
  "technical": "Concise intro paragraph summarizing the core mechanism or factual picture.",
  "technicalSections": [
    { "heading": "Core Mechanism / Key Facts", "body": "2-3 dense, accurate sentences." },
    { "heading": "How It Works in Practice / Impact", "body": "2-3 dense sentences with specific details, numbers, or milestones." }
  ],
  "steps": [
    "1. Step label — clear explanation",
    "2. Step label — clear explanation",
    "3. Step label — clear explanation",
    "4. Step label — clear explanation",
    "5. Step label — clear explanation"
  ],
  "compareTable": {
    "headers": ["Aspect", "Option / Concept A", "Option / Concept B"],
    "rows": [
      ["...", "...", "..."],
      ["...", "...", "..."],
      ["...", "...", "..."],
      ["...", "...", "..."]
    ]
  },
  "examples": [
    "Concrete real-world example 1",
    "Concrete real-world example 2"
  ],
  "keyTakeaways": [
    "Takeaway 1",
    "Takeaway 2",
    "Takeaway 3"
  ]
}`;
      const result = await runGeminiJson<Record<string, unknown>>(prompt, apiKey, { useSearch: false });
      if (!result.ok) {
        res.status(result.status).json({ error: result.code, message: result.message });
        return;
      }
      const data = result.data || {};
      const domain = String(data.domain || 'General Knowledge');
      res.status(200).json({
        source: 'ai',
        answer: {
          ...data,
          domain,
          source: 'Gemini AI',
          tier: `Verified · ${domain}`,
          url: wikiSearchUrl,
        },
      });
      return;
    }

    res.status(400).json({ error: 'UNKNOWN_ACTION', message: 'Unsupported action.' });
  } catch (err) {
    console.error('[learn-ai] unhandled error:', err);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: err instanceof Error ? err.message : 'Learning assistant failed.',
    });
  }
}
