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
   "studyGuide": {
     "overview": string (concise 2-3 sentence explanation of the topic),
     "keyConcepts": [{ "title": string, "explanation": string }],
     "coreTakeaways": string[],
     "studyTips": string
   },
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
- Extract ALL units/chapters, topics, and sequential subtopics from the user's syllabus. Do NOT invent unrelated topics.
- Generate a thorough, clear "studyGuide" for EVERY topic covering key concepts, concise explanations, and core takeaways.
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

    if (action === 'evaluate-progress') {
      const topics = Array.isArray(body.topics) ? body.topics.slice(0, 50) : [];
      const dailyPlan = Array.isArray(body.dailyPlan) ? body.dailyPlan.slice(0, 60) : [];
      const dailyMinutes = Math.max(20, Number(body.dailyMinutes) || 60);
      const examDate = String(body.examDate || '').trim();
      const today = new Date().toISOString().slice(0, 10);

      if (!topics.length) {
        res.status(400).json({ error: 'NO_TOPICS', message: 'No syllabus topics to evaluate.' });
        return;
      }

      const prompt = `You are CareerMitra's AI syllabus progress & pacing evaluator.
Today's date: ${today}. User daily study budget: ${dailyMinutes} minutes/day. Exam/target date: ${examDate || 'flexible'}.

Evaluate the total syllabus workload, verified completed tasks/topics, and daily pacing to calculate accurate daily progress targets and overall completion metrics.
Only count tasks with done=true (AI-verified) as completed.

Topics JSON:
${JSON.stringify(topics.map((t: Record<string, unknown>) => ({
  title: t.title,
  difficulty: t.difficulty,
  estimatedMinutes: t.estimatedMinutes,
  status: t.status,
  needsRevision: Boolean(t.needsRevision),
})))}

Daily Plan JSON:
${JSON.stringify(dailyPlan)}

Return ONLY valid JSON:
{
  "overallPercent": number (0-100 integer weighted by task/topic workload),
  "dailyTargetMinutes": number,
  "dailyCompletedMinutes": number,
  "dailyProgressPercent": number (0-100 integer),
  "tasksCompletedToday": number,
  "tasksTargetToday": number,
  "pacingStatus": "Ahead"|"On Track"|"Needs Focus"|"Behind",
  "paceSummary": string (1-2 concise sentences summarizing today's target, remaining workload, and pacing),
  "nextFocusTopic": string
}`;

      const result = await runGeminiJson<Record<string, unknown>>(prompt, apiKey);
      if (!result.ok) {
        res.status(result.status).json({ error: result.code, message: result.message });
        return;
      }
      res.status(200).json({
        source: 'ai',
        progress: {
          ...result.data,
          evaluatedAt: new Date().toISOString(),
        },
      });
      return;
    }

    if (action === 'generate-task-validation') {
      const task = (body.task ?? {}) as Record<string, unknown>;
      const topic = (body.topic ?? {}) as Record<string, unknown>;
      const count = Math.min(4, Math.max(2, Number(body.count) || 3));

      if (!task.taskTitle && !topic.title) {
        res.status(400).json({ error: 'MISSING_TASK', message: 'Specify a study task to validate.' });
        return;
      }

      const prompt = `You are CareerMitra's AI study progress validator.
Generate EXACTLY ${count} targeted concept-verification questions based strictly on this study task and its Study Guide.
CRITICAL OPTION LENGTH RULE: All 4 multiple-choice options MUST be similar in length (do NOT make the correct option noticeably longer than distractors).

Study Task: ${JSON.stringify(task)}
Topic & Study Guide: ${JSON.stringify(topic)}

Return ONLY a JSON array of ${count} objects:
[{
  "id": string,
  "conceptTitle": string (which concept from the Study Guide this checks),
  "question": string,
  "options": [string, string, string, string],
  "correctIndex": 0|1|2|3,
  "explanation": string (1 concise sentence referencing the Study Guide)
}]`;

      const result = await runGeminiJson<unknown[]>(prompt, apiKey);
      if (!result.ok) {
        res.status(result.status).json({ error: result.code, message: result.message });
        return;
      }
      res.status(200).json({ source: 'ai', questions: result.data });
      return;
    }

    if (action === 'evaluate-task-validation') {
      const task = (body.task ?? {}) as Record<string, unknown>;
      const topic = (body.topic ?? {}) as Record<string, unknown>;
      const questions = Array.isArray(body.questions) ? body.questions : [];
      const answers = Array.isArray(body.answers) ? body.answers : [];

      if (!questions.length) {
        res.status(400).json({ error: 'MISSING_QUESTIONS', message: 'No validation questions supplied.' });
        return;
      }

      const results = questions.map((q: Record<string, unknown>, idx: number) => {
        const selectedIndex = answers[idx];
        const isCorrect = selectedIndex === q.correctIndex;
        return {
          id: String(q.id || `val-q-${idx}`),
          conceptTitle: String(q.conceptTitle || topic.title || task.topicTitle || 'Concept'),
          question: String(q.question || ''),
          selectedIndex,
          correctIndex: q.correctIndex,
          isCorrect,
          explanation: String(q.explanation || ''),
        };
      });

      const total = results.length;
      const passThreshold = Math.max(1, Math.ceil(total * 0.66));
      const score = results.filter((r) => r.isCorrect).length;
      const passed = score >= passThreshold;
      const missedConcepts = Array.from(
        new Set(results.filter((r) => !r.isCorrect).map((r) => r.conceptTitle)),
      );

      let feedbackSummary = passed
        ? `Passed AI validation (${score}/${total}). Task verified and daily progress updated.`
        : `Not passed yet (${score}/${total}; need ${passThreshold}/${total}). Review ${missedConcepts.join(', ') || 'the Study Guide'} and retry.`;

      const prompt = `A student just took an AI progress validation check for task "${String(task.taskTitle || topic.title || '')}" (score ${score}/${total}, passed=${passed}).
Missed concepts: ${JSON.stringify(missedConcepts)}.
Topic Study Guide: ${JSON.stringify(topic.studyGuide || topic.lessonSummary || '')}.
Write 1-2 concise sentences of specific, constructive feedback: ${passed ? 'confirm mastery and highlight the next step.' : 'explain clearly which concepts from the Study Guide to review before retrying.'}
Return ONLY JSON: { "feedbackSummary": string }`;

      const aiFeedback = await runGeminiJson<{ feedbackSummary: string }>(prompt, apiKey);
      if (aiFeedback.ok && aiFeedback.data?.feedbackSummary) {
        feedbackSummary = aiFeedback.data.feedbackSummary;
      }

      res.status(200).json({
        source: aiFeedback.ok ? 'ai' : 'deterministic',
        passed,
        score,
        total,
        passThreshold,
        missedConcepts,
        feedbackSummary,
        results,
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
