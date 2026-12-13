import { useEffect, useMemo, useState } from "react";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  limit,
  setDoc,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { apiAuthHeaders } from "../lib/apiAuth";
import { hasValidGeminiKey, generateGeminiJson } from "../lib/gemini";
import { useAuth } from "../context/AuthContext";
import { relativeDate } from "../lib/stages";
import {
  answerTopicDoubtLocally,
  buildStructuredStudyPlan,
  evaluateSyllabusProgressLocally,
  extractSyllabusFileText,
  generateAdaptiveSyllabusQuiz,
  generateDailyStudySchedule,
  normalizeTopicStudyGuide,
} from "../lib/learningEngine";
import AppShell from "../components/AppShell";
import { Magnetic } from "../components/Magnetic";
import TaskValidationModal from "../components/TaskValidationModal";

const SAMPLE_QUESTIONS = [
  "How does a TV work?",
  "Explain linked lists with an example",
  "How does Zara make money if its clothes are so cheap?",
  "What to check when buying a keyboard?",
];

const SAMPLE_SYLLABUS = `Subject: Data Structures & Algorithms
Unit 1: Foundations & Linear Structures
- Variables, Pointers & Memory Allocation: stack vs heap, references, time complexity basics
- Arrays & Strings: 1D/2D arrays, indexing, sliding window, two-pointer techniques
- Linked Lists: singly linked list, doubly linked list, cycle detection
Unit 2: Non-Linear Structures & Algorithms
- Stacks & Queues: monotonic stack, circular queue, expression evaluation
- Recursion & Backtracking: call stack, base cases, subsets, N-Queens
- Binary Trees & BST: traversals, height, lowest common ancestor`;

const KNOWLEDGE_BASE = {
  "how does a tv work": {
    title: "How a Television Works",
    source: "Encyclopaedia Britannica",
    tier: "Well established",
    url: "https://www.britannica.com/technology/television-technology",
    eli5: "A TV takes invisible signals from the air or a cable and turns them into millions of tiny red, green, and blue dots that light up super fast to make moving pictures.",
    technical: "Modern LED/OLED displays decode compressed digital video streams (H.264/HEVC) into RGB subpixel luminance values refreshed at 60–120 Hz via thin-film transistor backplanes.",
    steps: [
      "1. The tuner or HDMI port receives encoded video and audio data.",
      "2. The video processor decodes frames and scales them to the screen resolution.",
      "3. Each pixel's red, green, and blue subpixels light up at exact brightness levels.",
      "4. Your eyes blend 60+ frames per second into smooth motion.",
    ],
    compare: "LCD/LED uses a backlight behind liquid crystals; OLED lights each pixel individually for deeper blacks.",
  },
  "explain linked lists with an example": {
    title: "Linked Lists Explained",
    source: "MIT OpenCourseWare",
    tier: "Highest trust",
    url: "https://ocw.mit.edu/",
    eli5: "Imagine a treasure hunt where each clue tells you where the next clue is hidden. That's a linked list: each item holds its own value plus a pointer to the next item.",
    technical: "A singly linked list is a linear data structure of nodes where each node stores data and a next reference (O(1) head insertion, O(n) random access).",
    steps: [
      "1. Create a Node with `value` and `next` pointer.",
      "2. Point `head` to the first node.",
      "3. To insert at the front, set `newNode.next = head` and `head = newNode`.",
      "4. The last node points to `null`.",
    ],
    compare: "Arrays give instant index lookup O(1) but costly middle inserts; Linked Lists give O(1) pointer-based inserts without shifting elements.",
  },
};

function buildFallbackAnswer(question) {
  const key = question.trim().toLowerCase().replace(/\?+$/, "");
  for (const k of Object.keys(KNOWLEDGE_BASE)) {
    if (key.includes(k.replace(/\?+$/, "")) || k.includes(key)) {
      return KNOWLEDGE_BASE[k];
    }
  }
  return {
    title: question.trim(),
    source: "Wikipedia & Verified Open Textbooks",
    tier: "Well established",
    url: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(question.trim())}`,
    eli5: `In plain words, "${question.trim()}" is best understood by breaking it into what it does, why it matters, and one real-life example you already know.`,
    technical: `Verified reference summary for "${question.trim()}": core definitions, underlying principles, and primary source citations.`,
    steps: [
      `1. Identify the core concept behind "${question.trim()}".`,
      "2. Check primary definitions from official documentation or encyclopaedias.",
      "3. Practice with one concrete example and test yourself.",
    ],
    compare: "Always cross-check community summaries against official portals or peer-reviewed textbooks.",
  };
}

async function fetchWikipediaArticle(question) {
  const searchRes = await fetch(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      question
    )}&srlimit=1&format=json&origin=*`
  );
  if (!searchRes.ok) return null;
  const searchJson = await searchRes.json();
  const topHit = searchJson?.query?.search?.[0];
  if (!topHit?.title) return null;

  const summaryRes = await fetch(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topHit.title)}`
  );
  if (!summaryRes.ok) {
    return {
      title: topHit.title,
      extract: String(topHit.snippet || "").replace(/<[^>]+>/g, ""),
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(topHit.title.replace(/ /g, "_"))}`,
    };
  }
  const summaryJson = await summaryRes.json();
  return {
    title: summaryJson.title || topHit.title,
    extract: summaryJson.extract || "",
    url:
      summaryJson?.content_urls?.desktop?.page ||
      `https://en.wikipedia.org/wiki/${encodeURIComponent((summaryJson.title || topHit.title).replace(/ /g, "_"))}`,
  };
}

async function fetchGeminiDirectAnswer({ question, stage }) {
  if (!hasValidGeminiKey()) return null;

  const stageLabel = stage || "student";
  const wikiSearchUrl = `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(question.trim())}`;

  const prompt = `You are CareerMitra's expert tutor and knowledge engine. Answer the user's question directly, accurately, and thoroughly for a "${stageLabel}" life stage learner (use relatable Indian/global context where natural).
Question: "${question}"

Rules:
- Give a direct, factual, comprehensive answer — never vague filler like "it is best understood by breaking it down".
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

  const result = await generateGeminiJson(prompt, {
    temperature: 0.3,
    maxOutputTokens: 2400,
    timeoutMs: 12000,
  });
  return result ? { ...result, wikiSearchUrl } : null;
}

async function postLearnAi(payload) {
  try {
    const res = await fetch("/api/learn-ai", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await apiAuthHeaders()) },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn(`[Learn] /api/learn-ai returned ${res.status}:`, errText.slice(0, 200));
      return null;
    }
    return await res.json();
  } catch (err) {
    console.warn("[Learn] /api/learn-ai request failed:", err);
    return null;
  }
}

export default function LearnPage() {
  const { user, profile, saveProfile, showToast, blockedIds, blockedByIds } = useAuth();

  const [tab, setTab] = useState("explore");
  const [queryText, setQueryText] = useState("");
  const [format, setFormat] = useState("eli5");
  const [currentAnswer, setCurrentAnswer] = useState(null);
  const [searching, setSearching] = useState(false);
  const [history, setHistory] = useState([]);
  const [historySearch, setHistorySearch] = useState("");
  const [historyPage, setHistoryPage] = useState(1);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [restoredFromCache, setRestoredFromCache] = useState(null);

  // Syllabus & Study Plan state
  const [syllabusText, setSyllabusText] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [focusNote, setFocusNote] = useState("");
  const [buildingPlan, setBuildingPlan] = useState(false);
  const [syllabusError, setSyllabusError] = useState("");
  const [topics, setTopics] = useState([]);
  const [studyPlan, setStudyPlan] = useState(null);
  const [activeTopic, setActiveTopic] = useState(null);
  const [doubtText, setDoubtText] = useState("");
  const [doubtReply, setDoubtReply] = useState("");
  const [askingDoubt, setAskingDoubt] = useState(false);
  const [loadingLearn, setLoadingLearn] = useState(true);
  const [validatingTask, setValidatingTask] = useState(null);
  const [evaluatingProgress, setEvaluatingProgress] = useState(false);

  // Adaptive Quiz state
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState([]);
  const [quizDone, setQuizDone] = useState(false);
  const [quizHistory, setQuizHistory] = useState([]);

  // Create Course state
  const [courseTitle, setCourseTitle] = useState("");
  const [courseCategory, setCourseCategory] = useState("Web Development");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseLevel, setCourseLevel] = useState("Beginner");
  const [courseOutcomes, setCourseOutcomes] = useState("");
  const [coursePrerequisites, setCoursePrerequisites] = useState("");
  const [myCourses, setMyCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [registeredCourseIds, setRegisteredCourseIds] = useState({});
  const [savingCourse, setSavingCourse] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoadingLearn(true);
    (async () => {
      try {
        const [histSnap, sylSnap, quizSnap, courseSnap] = await Promise.all([
          getDocs(query(collection(db, "users", user.uid, "learnHistory"), orderBy("createdAt", "desc"), limit(10))),
          getDocs(query(collection(db, "users", user.uid, "syllabus"), orderBy("createdAt", "desc"))),
          getDocs(query(collection(db, "users", user.uid, "quizzes"), orderBy("createdAt", "desc"), limit(10))),
          getDocs(collection(db, "courses")),
        ]);
        if (!active) return;
        const hidden = new Set([...blockedIds, ...blockedByIds]);
        setHistory(histSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

        const allSylDocs = sylSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const planDoc = allSylDocs.find((d) => d.docType === "study_plan") || null;
        const topicDocs = allSylDocs
          .filter((d) => d.docType !== "study_plan")
          .sort((a, b) => (a.order || 999) - (b.order || 999));

        setStudyPlan(planDoc);
        setTopics(topicDocs);
        if (planDoc?.examDate) setExamDate(planDoc.examDate);
        if (planDoc?.dailyMinutes) setDailyMinutes(planDoc.dailyMinutes);
        if (planDoc && !planDoc.aiProgress && topicDocs.length > 0) {
          const computed = evaluateSyllabusProgressLocally({
            topics: topicDocs,
            dailyPlan: planDoc.dailyPlan || [],
            dailyMinutes: planDoc.dailyMinutes || 60,
            examDate: planDoc.examDate || "",
          });
          setStudyPlan({ ...planDoc, aiProgress: computed });
        }
        setQuizHistory(quizSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setMyCourses(
          courseSnap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter(
              (c) =>
                c.creatorId === user.uid ||
                (c.status === "verified" && !hidden.has(c.creatorId)),
            )
        );
      } catch (err) {
        console.error("Failed to load Learn data:", err);
      } finally {
        if (active) setLoadingLearn(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user, blockedIds, blockedByIds]);

  const handleExplore = async (qOverride) => {
    const q = (qOverride ?? queryText).trim();
    if (!q) return;
    setQueryText(q);
    setSearching(true);

    const fallback = buildFallbackAnswer(q);
    const wikiSearchUrl = `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`;
    let ans = fallback;

    try {
      // Primary: Direct Gemini AI call (fast Flash model)
      const gemini = await fetchGeminiDirectAnswer({
        question: q,
        stage: profile?.stage,
      }).catch(() => null);

      if (gemini) {
        ans = {
          title: gemini.title || q,
          domain: gemini.domain || "General Knowledge",
          source: "Gemini AI",
          tier: gemini.domain ? `Verified · ${gemini.domain}` : "Gemini AI Synthesis",
          url: wikiSearchUrl,
          eli5: gemini.eli5 || fallback.eli5,
          technical: gemini.technical || fallback.technical,
          technicalSections: Array.isArray(gemini.technicalSections) ? gemini.technicalSections : [],
          steps: Array.isArray(gemini.steps) && gemini.steps.length ? gemini.steps : fallback.steps,
          compare: fallback.compare,
          compareTable: gemini.compareTable || null,
          examples: Array.isArray(gemini.examples) ? gemini.examples.filter(Boolean) : [],
          keyTakeaways: Array.isArray(gemini.keyTakeaways) ? gemini.keyTakeaways.filter(Boolean) : [],
        };
      } else {
        // Secondary: server-side Learn AI endpoint (uses server GEMINI_API_KEY)
        const aiApi = await postLearnAi({ action: "explore", question: q, stage: profile?.stage });
        if (aiApi?.answer?.title) {
          ans = {
            ...aiApi.answer,
            source: "Gemini AI",
            tier: aiApi.answer.domain ? `Verified · ${aiApi.answer.domain}` : "Gemini AI Synthesis",
            url: aiApi.answer.url || wikiSearchUrl,
            technicalSections: Array.isArray(aiApi.answer.technicalSections)
              ? aiApi.answer.technicalSections
              : [],
            examples: Array.isArray(aiApi.answer.examples) ? aiApi.answer.examples.filter(Boolean) : [],
            keyTakeaways: Array.isArray(aiApi.answer.keyTakeaways)
              ? aiApi.answer.keyTakeaways.filter(Boolean)
              : [],
          };
        } else {
          // Emergency fallback ONLY when Gemini & server API are unavailable / missing key
          const wiki = await fetchWikipediaArticle(q).catch(() => null);
          if (wiki && wiki.extract) {
            const sentences = wiki.extract.split(/(?<=[.!?])\s+/).filter(Boolean);
            ans = {
              title: wiki.title,
              domain: "Reference Summary",
              source: `Wikipedia (${wiki.title}) · Fallback`,
              tier: "Offline / Key Fallback",
              url: wiki.url || wikiSearchUrl,
              eli5: sentences.slice(0, 2).join(" ") || wiki.extract,
              technical: wiki.extract,
              technicalSections: [],
              steps: sentences.slice(0, 4).map((s, idx) => `${idx + 1}. ${s}`),
              compare: fallback.compare,
              compareTable: null,
              examples: [],
              keyTakeaways: [],
            };
          }
        }
      }
    } finally {
      setSearching(false);
    }

    setCurrentAnswer(ans);
    setRestoredFromCache(null);
    setConfirmClearHistory(false);
    setHistoryPage(1);
    setHistorySearch("");

    const entry = {
      question: q,
      source: ans.source,
      tier: ans.tier,
      format,
      stage: profile?.stage || "student",
      answer: ans,
      createdAt: new Date().toISOString(),
    };
    const tempId = `local-${Date.now()}`;
    setHistory((prev) => [{ id: tempId, ...entry }, ...prev].slice(0, 25));

    if (user) {
      try {
        const ref = await addDoc(collection(db, "users", user.uid, "learnHistory"), entry);
        setHistory((prev) =>
          prev.map((item) => (item.id === tempId ? { ...item, id: ref.id } : item)),
        );
        await saveProfile({ xp: (profile?.xp || 0) + 10 }).catch(() => {});
      } catch (err) {
        console.error("Failed to save learn history:", err);
      }
    }
  };

  const handleRestoreHistory = (item) => {
    setQueryText(item.question || "");
    if (item.answer && typeof item.answer === "object" && item.answer.title) {
      setCurrentAnswer(item.answer);
      if (item.format) setFormat(item.format);
      setRestoredFromCache({ question: item.question, createdAt: item.createdAt });
      showToast?.("Restored cached answer instantly.");
      return;
    }
    setRestoredFromCache(null);
    void handleExplore(item.question);
  };

  const handleDeleteHistoryItem = async (id, e) => {
    e?.stopPropagation();
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (!user || !id) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "learnHistory", id));
    } catch (err) {
      console.error("Failed to delete history item:", err);
    }
  };

  const handleClearAllHistory = async () => {
    const itemsToDelete = history.slice();
    setHistory([]);
    setConfirmClearHistory(false);
    setHistoryPage(1);
    setHistorySearch("");
    if (!user || itemsToDelete.length === 0) return;
    try {
      await Promise.all(
        itemsToDelete.map((item) =>
          deleteDoc(doc(db, "users", user.uid, "learnHistory", item.id)).catch(() => {}),
        ),
      );
      showToast?.("Recent searches cleared.");
    } catch (err) {
      console.error("Failed to clear history:", err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const extracted = await extractSyllabusFileText(file);
      if (!extracted.trim()) {
        showToast(
          "Could not extract readable text from that file. Try pasting text or a .txt/.md file.",
          "error"
        );
        return;
      }
      setUploadedFileName(file.name);
      setSyllabusText(extracted.slice(0, 16000));
      showToast(`Loaded syllabus from ${file.name}`);
    } catch (err) {
      console.error(err);
      showToast("Could not read syllabus file.", "error");
    }
  };

  const persistStudyPlanDoc = async (planPayload) => {
    if (!user) return null;
    if (studyPlan?.id) {
      await setDoc(doc(db, "users", user.uid, "syllabus", studyPlan.id), planPayload, { merge: true });
      const next = { id: studyPlan.id, ...planPayload };
      setStudyPlan(next);
      return next;
    }
    const ref = await addDoc(collection(db, "users", user.uid, "syllabus"), planPayload);
    const next = { id: ref.id, ...planPayload };
    setStudyPlan(next);
    return next;
  };

  const computeAiProgress = async (targetTopics, targetPlan, { persist = true } = {}) => {
    const localProgress = evaluateSyllabusProgressLocally({
      topics: targetTopics,
      dailyPlan: targetPlan?.dailyPlan || [],
      dailyMinutes: targetPlan?.dailyMinutes || dailyMinutes,
      examDate: targetPlan?.examDate || examDate,
    });

    setEvaluatingProgress(true);
    let resolved = localProgress;
    try {
      const apiRes = await postLearnAi({
        action: "evaluate-progress",
        topics: targetTopics,
        dailyPlan: targetPlan?.dailyPlan || [],
        dailyMinutes: targetPlan?.dailyMinutes || dailyMinutes,
        examDate: targetPlan?.examDate || examDate,
      });

      if (apiRes?.progress && typeof apiRes.progress.overallPercent === "number") {
        resolved = { ...localProgress, ...apiRes.progress };
      } else if (hasValidGeminiKey()) {
        const prompt = `Evaluate this syllabus progress strictly from verified done=true tasks and topic workload.
Topics: ${JSON.stringify(
          targetTopics.map((t) => ({
            title: t.title,
            difficulty: t.difficulty,
            estimatedMinutes: t.estimatedMinutes,
            status: t.status,
            needsRevision: Boolean(t.needsRevision),
          })),
        )}
Daily Plan: ${JSON.stringify(targetPlan?.dailyPlan || [])}
Daily budget: ${targetPlan?.dailyMinutes || dailyMinutes} min/day. Exam date: ${targetPlan?.examDate || examDate || "flexible"}.
Return ONLY JSON: { "overallPercent": 0, "dailyTargetMinutes": 60, "dailyCompletedMinutes": 0, "dailyProgressPercent": 0, "tasksCompletedToday": 0, "tasksTargetToday": 2, "pacingStatus": "On Track", "paceSummary": "...", "nextFocusTopic": "..." }`;
        const geminiRes = await generateGeminiJson(prompt, { temperature: 0.2, timeoutMs: 8000 }).catch(
          () => null,
        );
        if (geminiRes && typeof geminiRes.overallPercent === "number") {
          resolved = { ...localProgress, ...geminiRes, evaluatedAt: new Date().toISOString() };
        }
      }
    } finally {
      setEvaluatingProgress(false);
    }

    const clamped = {
      ...resolved,
      overallPercent: Math.max(0, Math.min(100, Math.round(Number(resolved.overallPercent) || 0))),
      dailyProgressPercent: Math.max(
        0,
        Math.min(100, Math.round(Number(resolved.dailyProgressPercent) || 0)),
      ),
      dailyTargetMinutes: Math.max(20, Math.round(Number(resolved.dailyTargetMinutes) || 60)),
      dailyCompletedMinutes: Math.max(0, Math.round(Number(resolved.dailyCompletedMinutes) || 0)),
      tasksCompletedToday: Math.max(0, Math.round(Number(resolved.tasksCompletedToday) || 0)),
      tasksTargetToday: Math.max(1, Math.round(Number(resolved.tasksTargetToday) || 1)),
    };

    if (persist && targetPlan) {
      await persistStudyPlanDoc({ ...targetPlan, aiProgress: clamped, updatedAt: new Date().toISOString() });
    }
    return clamped;
  };

  const handleAddSyllabus = async (e) => {
    e.preventDefault();
    if (!user) return;
    const rawText = syllabusText.trim();
    if (!rawText) {
      setSyllabusError("Paste your syllabus or upload a syllabus file first.");
      showToast("Paste or upload your syllabus first.", "error");
      return;
    }

    setBuildingPlan(true);
    setSyllabusError("");
    try {
      let aiData = await postLearnAi({
        action: "parse-syllabus",
        syllabusText: rawText,
        examDate,
        dailyMinutes,
        stage: profile?.stage || "student",
        focusNote,
      });

      if ((!aiData || !Array.isArray(aiData.topics) || aiData.topics.length === 0) && hasValidGeminiKey()) {
        const today = new Date().toISOString().slice(0, 10);
        const prompt = `Read and analyze this ENTIRE syllabus carefully. Do NOT put the whole syllabus or an entire unit into one day. Break every subject, unit, and chapter down into MANY small, doable, bite-sized topics and daily study chunks (each 20–45 minutes, easy to start and easy to finish) spread across multiple days according to the daily budget.
Return ONLY valid JSON with:
1. "roadmapSummary": string
2. "subjects": [{ "name": string, "chapters": [{ "name": string, "topicTitles": string[] }] }]
3. "topics": [{ "order": number, "subject": string, "chapter": string, "title": string, "subtopics": string[], "prerequisites": string[], "difficulty": "Easy"|"Medium"|"Hard", "estimatedMinutes": number, "lessonSummary": string, "keyPoints": string[], "analogy": string, "studyGuide": { "overview": string, "keyConcepts": [{ "title": string, "explanation": string }], "coreTakeaways": string[], "studyTips": string }, "recommendedCourses": [{ "title": string, "provider": string, "url": string, "free": boolean, "reason": string }], "recommendedVideos": [{ "title": string, "channel": string, "url": string, "duration": string, "focus": string }] }]
4. "dailyPlan": [{ "day": number, "date": "YYYY-MM-DD", "totalMinutes": number, "tasks": [{ "topicTitle": string, "subject": string, "chapter": string, "taskTitle": string, "minutes": number, "difficulty": "Easy"|"Medium"|"Hard", "isRevision": false }] }]
Today: ${today}. Daily budget: ${dailyMinutes} min/day. Exam date: ${examDate || "flexible"}. Note: "${focusNote || "none"}".
SYLLABUS:
${rawText.slice(0, 20000)}`;
        aiData = await generateGeminiJson(prompt, { temperature: 0.25, timeoutMs: 28000 }).catch(() => null);
      }

      const structured =
        aiData && Array.isArray(aiData.topics) && aiData.topics.length > 0
          ? aiData
          : buildStructuredStudyPlan({
              syllabusText: rawText,
              examDate,
              dailyMinutes,
              stage: profile?.stage || "student",
            });

      if (!structured.topics.length) {
        setSyllabusError("Could not identify topics from that text. Try listing units/topics on separate lines.");
        return;
      }

      const now = new Date().toISOString();
      const createdTopics = [];
      for (const item of structured.topics.slice(0, 40)) {
        const studyGuide = normalizeTopicStudyGuide(item);
        const topicDoc = {
          docType: "topic",
          order: item.order || createdTopics.length + 1,
          subject: String(item.subject || "Core Syllabus"),
          chapter: String(item.chapter || "Unit 1"),
          title: String(item.title || "").trim(),
          subtopics: Array.isArray(item.subtopics) ? item.subtopics.slice(0, 15) : [],
          prerequisites: Array.isArray(item.prerequisites) ? item.prerequisites.slice(0, 8) : [],
          difficulty: ["Easy", "Medium", "Hard"].includes(item.difficulty) ? item.difficulty : "Medium",
          estimatedMinutes: Number(item.estimatedMinutes) || 45,
          status: "Not Started",
          needsRevision: false,
          incorrectCount: 0,
          weakScore: 0,
          lessonSummary: String(item.lessonSummary || studyGuide.overview || ""),
          keyPoints:
            Array.isArray(item.keyPoints) && item.keyPoints.length > 0
              ? item.keyPoints.slice(0, 8)
              : studyGuide.coreTakeaways.slice(0, 8),
          analogy: String(item.analogy || studyGuide.studyTips || ""),
          studyGuide,
          recommendedCourses: Array.isArray(item.recommendedCourses) ? item.recommendedCourses.slice(0, 3) : [],
          recommendedVideos: Array.isArray(item.recommendedVideos) ? item.recommendedVideos.slice(0, 3) : [],
          createdAt: now,
        };
        const ref = await addDoc(collection(db, "users", user.uid, "syllabus"), topicDoc);
        createdTopics.push({ id: ref.id, ...topicDoc });
      }

      const mergedTopics = [...createdTopics, ...topics].sort((a, b) => (a.order || 999) - (b.order || 999));
      const topicIdByTitle = new Map(
        mergedTopics.map((t) => [String(t.title || "").trim().toLowerCase(), t.id]),
      );

      const computedDailyPlan =
        Array.isArray(structured.dailyPlan) && structured.dailyPlan.length > 0 && topics.length === 0
          ? structured.dailyPlan.map((d, dIdx) => ({
              ...d,
              tasks: (d.tasks || []).map((task, tIdx) => ({
                ...task,
                id: task.id || `day-${dIdx + 1}-t-${tIdx + 1}`,
                topicId:
                  task.topicId ||
                  topicIdByTitle.get(String(task.topicTitle || "").trim().toLowerCase()) ||
                  null,
                done: false,
              })),
            }))
          : generateDailyStudySchedule(mergedTopics, { examDate, dailyMinutes });

      const planPayload = {
        docType: "study_plan",
        roadmapSummary:
          structured.roadmapSummary ||
          `Study roadmap for ${mergedTopics.length} topics (${dailyMinutes} min/day).`,
        examDate: examDate || "",
        dailyMinutes: Number(dailyMinutes) || 60,
        subjects: Array.isArray(structured.subjects) ? structured.subjects : [],
        dailyPlan: computedDailyPlan,
        createdAt: studyPlan?.createdAt || now,
        updatedAt: now,
      };

      const savedPlan = await persistStudyPlanDoc(planPayload);
      setTopics(mergedTopics);
      setActiveTopic(createdTopics[0] || null);
      setSyllabusText("");
      setUploadedFileName("");
      await computeAiProgress(mergedTopics, savedPlan || planPayload);
      showToast(
        `Built study plan & Study Guides: ${createdTopics.length} topics across ${computedDailyPlan.length} daily sessions!`
      );
    } catch (err) {
      console.error(err);
      setSyllabusError("Could not build or save your study plan. Please try again.");
      showToast("Could not save syllabus study plan.", "error");
    } finally {
      setBuildingPlan(false);
    }
  };

  const regenerateSchedule = async (updatedTopics = topics, currentPlan = studyPlan) => {
    if (!user || updatedTopics.length === 0) return;
    const verifiedTasks = (currentPlan?.dailyPlan || [])
      .flatMap((d) => d.tasks || [])
      .filter((t) => Boolean(t.done));
    const generated = generateDailyStudySchedule(updatedTopics, { examDate, dailyMinutes });
    const nextDailyPlan =
      verifiedTasks.length > 0 && generated.length > 0
        ? generated.map((d, idx) =>
            idx === 0
              ? {
                  ...d,
                  tasks: [
                    ...verifiedTasks.filter((vt) =>
                      updatedTopics.some(
                        (ut) =>
                          (vt.topicId && ut.id === vt.topicId) ||
                          ut.title.toLowerCase() === String(vt.topicTitle || "").toLowerCase(),
                      ),
                    ),
                    ...d.tasks,
                  ],
                }
              : d,
          )
        : generated;

    const basePlan = {
      ...(currentPlan || {}),
      docType: "study_plan",
      roadmapSummary:
        currentPlan?.roadmapSummary ||
        `Updated study roadmap for ${updatedTopics.length} topics (${dailyMinutes} min/day).`,
      examDate: examDate || "",
      dailyMinutes: Number(dailyMinutes) || 60,
      subjects: currentPlan?.subjects || [],
      dailyPlan: nextDailyPlan,
      createdAt: currentPlan?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const saved = await persistStudyPlanDoc(basePlan);
    await computeAiProgress(updatedTopics, saved || basePlan);
  };

  const handleTaskValidationPassed = async (dayNumber, task, evalResult) => {
    if (!user || !studyPlan) return;
    const now = new Date().toISOString();
    const nextDailyPlan = (studyPlan.dailyPlan || []).map((day) => {
      if (day.day !== dayNumber) return day;
      return {
        ...day,
        tasks: (day.tasks || []).map((t) =>
          t.id === task.id
            ? {
                ...t,
                done: true,
                verifiedByAi: true,
                verifiedAt: now,
                verifiedScore: `${evalResult.score}/${evalResult.total}`,
              }
            : t,
        ),
      };
    });

    const allTasksAfter = nextDailyPlan.flatMap((d) => d.tasks || []);
    const matchedTopic = topics.find(
      (t) =>
        (task.topicId && t.id === task.topicId) ||
        t.title.toLowerCase() === String(task.topicTitle || "").toLowerCase(),
    );

    let nextTopics = topics;
    let topicCompletedBonus = 0;

    if (matchedTopic) {
      const tasksForTopic = allTasksAfter.filter(
        (t) =>
          (t.topicId && t.topicId === matchedTopic.id) ||
          String(t.topicTitle || "").toLowerCase() === matchedTopic.title.toLowerCase(),
      );
      const allTopicTasksDone = tasksForTopic.length > 0 && tasksForTopic.every((t) => Boolean(t.done));
      const nextStatus = allTopicTasksDone ? "Done" : "In Progress";
      if (matchedTopic.status !== "Done" && nextStatus === "Done") {
        topicCompletedBonus = 20;
      }
      const topicPatch = {
        status: nextStatus,
        needsRevision: nextStatus === "Done" ? false : matchedTopic.needsRevision,
        lastReviewedAt: now,
      };
      await updateDoc(doc(db, "users", user.uid, "syllabus", matchedTopic.id), topicPatch).catch(() => {});
      nextTopics = topics.map((t) => (t.id === matchedTopic.id ? { ...t, ...topicPatch } : t));
      setTopics(nextTopics);
      if (activeTopic?.id === matchedTopic.id) {
        setActiveTopic({ ...activeTopic, ...topicPatch });
      }
    }

    const updatedPlan = {
      ...studyPlan,
      dailyPlan: nextDailyPlan,
      updatedAt: now,
    };
    await persistStudyPlanDoc(updatedPlan);
    await computeAiProgress(nextTopics, updatedPlan);

    const xpGain = 15 + topicCompletedBonus;
    await saveProfile({ xp: (profile?.xp || 0) + xpGain }).catch(() => {});
    showToast(
      topicCompletedBonus > 0
        ? `AI validation passed! "${matchedTopic.title}" completed (+${xpGain} XP) and daily progress updated.`
        : `AI validation passed! Task completed (+${xpGain} XP) and daily progress updated.`,
    );
  };

  const handleDeleteTopic = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "syllabus", id));
      const nextTopics = topics.filter((t) => t.id !== id);
      setTopics(nextTopics);
      if (activeTopic?.id === id) setActiveTopic(null);
      if (nextTopics.length > 0) {
        await regenerateSchedule(nextTopics);
      } else if (studyPlan?.id) {
        await deleteDoc(doc(db, "users", user.uid, "syllabus", studyPlan.id));
        setStudyPlan(null);
      }
    } catch {
      showToast("Could not remove topic.", "error");
    }
  };

  const handleAskDoubt = async (e) => {
    e.preventDefault();
    if (!doubtText.trim() || !activeTopic) return;
    const q = doubtText.trim();
    setAskingDoubt(true);
    const aiRes = await postLearnAi({ action: "topic-doubt", topic: activeTopic, question: q });
    setDoubtReply(aiRes?.answer || answerTopicDoubtLocally(activeTopic, q));
    setDoubtText("");
    setAskingDoubt(false);
  };

  const startAdaptiveQuiz = async () => {
    if (topics.length === 0) {
      showToast("Add or upload your syllabus first so quizzes come from your syllabus.", "error");
      return;
    }
    setGeneratingQuiz(true);
    setQuizDone(false);
    setQuizIdx(0);
    setSelectedOption(null);
    setQuizAnswers([]);

    const aiRes = await postLearnAi({
      action: "generate-quiz",
      topics: topics.map((t) => ({
        id: t.id,
        title: t.title,
        subject: t.subject,
        chapter: t.chapter,
        subtopics: t.subtopics,
        difficulty: t.difficulty,
        status: t.status,
        needsRevision: Boolean(t.needsRevision),
        incorrectCount: t.incorrectCount || 0,
      })),
      quizHistory: quizHistory.slice(0, 5),
      count: Math.min(8, Math.max(4, topics.length)),
    });

    const questions =
      aiRes && Array.isArray(aiRes.questions) && aiRes.questions.length > 0
        ? aiRes.questions
        : generateAdaptiveSyllabusQuiz(topics, quizHistory, Math.min(6, Math.max(4, topics.length)));

    setQuizQuestions(questions);
    setGeneratingQuiz(false);
  };

  const handleSelectOption = (optionIdx) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIdx);
  };

  const handleNextQuizStep = async () => {
    const q = quizQuestions[quizIdx];
    if (!q || selectedOption === null) return;
    const isCorrect = selectedOption === q.correctIndex;
    const nextAnswers = [
      ...quizAnswers,
      {
        question: q.question,
        topicId: q.topicId,
        topicTitle: q.topicTitle,
        difficulty: q.difficulty,
        selectedOption,
        correctIndex: q.correctIndex,
        options: q.options,
        isCorrect,
        explanation: q.explanation,
      },
    ];
    setQuizAnswers(nextAnswers);
    setSelectedOption(null);

    if (quizIdx + 1 < quizQuestions.length) {
      setQuizIdx(quizIdx + 1);
      return;
    }

    setQuizDone(true);
    const totalScore = nextAnswers.filter((a) => a.isCorrect).length;
    const missedTopicNames = Array.from(
      new Set(nextAnswers.filter((a) => !a.isCorrect).map((a) => a.topicTitle))
    );
    const masteredTopicNames = Array.from(
      new Set(
        nextAnswers
          .filter((a) => a.isCorrect && !missedTopicNames.includes(a.topicTitle))
          .map((a) => a.topicTitle)
      )
    );

    if (user) {
      try {
        const entry = {
          score: totalScore,
          total: nextAnswers.length,
          missedTopics: missedTopicNames,
          testedTopics: Array.from(new Set(nextAnswers.map((a) => a.topicTitle))),
          createdAt: new Date().toISOString(),
        };
        const ref = await addDoc(collection(db, "users", user.uid, "quizzes"), entry);
        setQuizHistory((prev) => [{ id: ref.id, ...entry }, ...prev].slice(0, 10));

        const updatedTopics = await Promise.all(
          topics.map(async (t) => {
            const wasMissed = missedTopicNames.includes(t.title);
            const wasMastered = masteredTopicNames.includes(t.title);
            if (!wasMissed && !wasMastered) return t;
            const patch = wasMissed
              ? {
                  needsRevision: true,
                  incorrectCount: (t.incorrectCount || 0) + 1,
                  weakScore: (t.weakScore || 0) + 1,
                  lastReviewedAt: new Date().toISOString(),
                }
              : {
                  needsRevision: false,
                  weakScore: Math.max(0, (t.weakScore || 0) - 1),
                  lastReviewedAt: new Date().toISOString(),
                };
            await updateDoc(doc(db, "users", user.uid, "syllabus", t.id), patch).catch(() => {});
            return { ...t, ...patch };
          })
        );

        setTopics(updatedTopics);
        await regenerateSchedule(updatedTopics);

        const currentSkills = (profile?.skills || []).slice();
        if (totalScore >= Math.ceil(nextAnswers.length / 2)) {
          masteredTopicNames.slice(0, 3).forEach((s) => {
            if (!currentSkills.includes(s)) currentSkills.push(s);
          });
        }
        await saveProfile({
          xp: (profile?.xp || 0) + totalScore * 15 + 10,
          skills: currentSkills,
        }).catch(() => {});

        showToast(
          missedTopicNames.length > 0
            ? `Quiz complete (${totalScore}/${nextAnswers.length}). Weak topics added back to your study plan!`
            : `Great score (${totalScore}/${nextAnswers.length})! +${totalScore * 15 + 10} XP`
        );
      } catch (err) {
        console.error("Failed to save quiz results:", err);
      }
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!user || !courseTitle.trim()) {
      showToast("Enter a course title.", "error");
      return;
    }
    setSavingCourse(true);
    try {
      const payload = {
        title: courseTitle.trim(),
        category: courseCategory,
        description: courseDesc.trim(),
        level: courseLevel,
        learningOutcomes: courseOutcomes
          .split(/\n|,/)
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 12),
        prerequisites: coursePrerequisites
          .split(/\n|,/)
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 12),
        creatorId: user.uid,
        creatorName: profile?.displayName || "Creator",
        status: "pending_verification",
        createdAt: new Date().toISOString(),
      };
      const ref = await addDoc(collection(db, "courses"), payload);
      setMyCourses((prev) => [{ id: ref.id, ...payload }, ...prev]);
      setCourseTitle("");
      setCourseDesc("");
      setCourseOutcomes("");
      setCoursePrerequisites("");
      showToast("Course submitted! It must be verified before publishing.");
    } catch (err) {
      console.error(err);
      showToast("Could not submit course.", "error");
    } finally {
      setSavingCourse(false);
    }
  };

  const groupedSyllabus = useMemo(() => {
    const groups = new Map();
    for (const t of topics) {
      const subj = t.subject || "Core Syllabus";
      if (!groups.has(subj)) groups.set(subj, []);
      groups.get(subj).push(t);
    }
    return Array.from(groups.entries());
  }, [topics]);

  const planStats = useMemo(() => {
    const doneTopics = topics.filter((t) => t.status === "Done").length;
    const weakCount = topics.filter((t) => t.needsRevision || (t.weakScore || 0) > 0).length;
    const allTasks = (studyPlan?.dailyPlan || []).flatMap((d) => d.tasks || []);
    const doneTasks = allTasks.filter((t) => t.done).length;
    const aiProgress =
      studyPlan?.aiProgress ||
      evaluateSyllabusProgressLocally({
        topics,
        dailyPlan: studyPlan?.dailyPlan || [],
        dailyMinutes: studyPlan?.dailyMinutes || dailyMinutes,
        examDate: studyPlan?.examDate || examDate,
      });
    return {
      totalTopics: topics.length,
      doneTopics,
      weakCount,
      totalTasks: allTasks.length,
      doneTasks,
      pct: aiProgress.overallPercent ?? 0,
      aiProgress,
    };
  }, [topics, studyPlan, dailyMinutes, examDate]);

  const activeStudyGuide = useMemo(
    () => (activeTopic ? normalizeTopicStudyGuide(activeTopic) : null),
    [activeTopic],
  );

  const findTopicForTask = (task) =>
    topics.find(
      (t) =>
        (task?.topicId && t.id === task.topicId) ||
        t.title.toLowerCase() === String(task?.topicTitle || "").toLowerCase(),
    ) || null;

  return (
    <AppShell
      active="learn"
      headerTitle="Learn"
      headerSubtitle="AI syllabus study plans, courses & videos, and adaptive quizzes"
    >
      {/* Tabs */}
      <div className="flex flex-wrap gap-sm border-b cm-border pb-md">
        {[
          { id: "explore", label: "Explore", icon: "search" },
          { id: "syllabus", label: `Syllabus (${topics.length})`, icon: "menu_book" },
          { id: "quiz", label: "Quizzes", icon: "quiz" },
          { id: "courses", label: "Courses", icon: "library_books" },
          { id: "create-course", label: "Create Course", icon: "add_circle" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`cm-btn !min-h-[44px] !py-sm !px-lg ${
              tab === t.id ? "cm-btn-primary" : "cm-btn-secondary"
            }`}
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              {t.icon}
            </span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {tab === "explore" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <div className="lg:col-span-2 flex flex-col gap-2xl">
            <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
              <h2 className="font-headline text-headline-md font-bold cm-text">
                Ask anything — with sources you can check
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleExplore();
                }}
                className="flex flex-col sm:flex-row gap-sm"
              >
                <input
                  type="text"
                  className="cm-input flex-1"
                  placeholder="Ask a factual, conceptual, or practical question…"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                />
                <Magnetic>
                  <button type="submit" disabled={searching} className="cm-btn cm-btn-primary shrink-0">
                    {searching ? "Searching…" : "Search"}
                  </button>
                </Magnetic>
              </form>

              <div className="flex flex-wrap gap-sm">
                {SAMPLE_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void handleExplore(q)}
                    className="cm-pill hover:[border-color:var(--primary)] cursor-pointer text-left"
                  >
                    <span className="font-label text-label-sm cm-text">{q}</span>
                  </button>
                ))}
              </div>
            </section>

            {currentAnswer && (
              <article className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
                <div className="flex flex-wrap items-start justify-between gap-md">
                  <h3 className="font-headline text-headline-md font-bold cm-text">
                    {currentAnswer.title}
                  </h3>
                  <span className="cm-pill">
                    <span className="material-symbols-outlined text-body-lg cm-success-ink" aria-hidden="true">
                      verified
                    </span>
                    <span className="font-label text-label-sm cm-text">
                      {currentAnswer.tier} · {currentAnswer.source}
                    </span>
                  </span>
                </div>

                {/* Format Switcher */}
                <div className="flex flex-wrap gap-xs p-xs rounded-md cm-surface-2 border cm-border self-start">
                  {[
                    { id: "eli5", label: "ELI5" },
                    { id: "technical", label: "Technical Deep Dive" },
                    { id: "steps", label: "Step-by-Step" },
                    { id: "compare", label: "Comparison Table" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFormat(f.id)}
                      className={`px-md py-xs rounded-sm font-label text-label-md ${
                        format === f.id ? "cm-surface cm-text cm-shadow-1 border cm-border" : "cm-muted"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="font-body text-body-lg cm-text leading-relaxed flex flex-col gap-md">
                  {format === "steps" ? (
                    <ul className="flex flex-col gap-sm">
                      {(currentAnswer.steps || []).map((s, idx) => (
                        <li key={idx} className="p-md rounded-sm cm-surface-2 border cm-border">
                          {s}
                        </li>
                      ))}
                    </ul>
                  ) : format === "compare" &&
                    currentAnswer.compareTable?.headers &&
                    currentAnswer.compareTable?.rows ? (
                    <div className="overflow-x-auto border cm-border rounded-md">
                      <table className="w-full text-left border-collapse">
                        <thead className="cm-surface-2 border-b cm-border">
                          <tr>
                            {currentAnswer.compareTable.headers.map((h) => (
                              <th key={h} className="px-lg py-md font-label text-label-md cm-text">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {currentAnswer.compareTable.rows.map((row, idx) => (
                            <tr key={idx} className="border-b cm-border last:border-b-0">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-lg py-md font-body text-body-md ${
                                    cIdx === 0 ? "font-semibold cm-text" : "cm-muted"
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : format === "technical" ? (
                    <div className="flex flex-col gap-md">
                      <p>{currentAnswer.technical}</p>
                      {Array.isArray(currentAnswer.technicalSections) &&
                        currentAnswer.technicalSections.length > 0 && (
                          <div className="grid grid-cols-1 gap-sm">
                            {currentAnswer.technicalSections.map((sec, idx) => (
                              <div key={idx} className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs">
                                <h4 className="font-label text-label-md cm-ink">{sec.heading}</h4>
                                <p className="font-body text-body-md cm-text leading-relaxed">{sec.body}</p>
                              </div>
                            ))}
                          </div>
                        )}
                    </div>
                  ) : (
                    <p>{currentAnswer[format]}</p>
                  )}

                  {Array.isArray(currentAnswer.examples) && currentAnswer.examples.length > 0 && (
                    <div className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs">
                      <p className="font-label text-label-sm cm-ink uppercase tracking-wide">
                        Real-World Examples
                      </p>
                      <ul className="list-disc pl-lg flex flex-col gap-xs font-body text-body-md cm-text">
                        {currentAnswer.examples.map((ex, idx) => (
                          <li key={idx}>{ex}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {Array.isArray(currentAnswer.keyTakeaways) && currentAnswer.keyTakeaways.length > 0 && (
                    <div className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs">
                      <p className="font-label text-label-sm cm-success-ink uppercase tracking-wide">
                        Key Takeaways
                      </p>
                      <ul className="list-disc pl-lg flex flex-col gap-xs font-body text-body-md cm-text">
                        {currentAnswer.keyTakeaways.map((kt, idx) => (
                          <li key={idx}>{kt}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="pt-md border-t cm-border flex flex-wrap items-center justify-between gap-md">
                  <div className="flex flex-wrap items-center gap-sm">
                    <span className="font-body text-body-md cm-muted">
                      Source: {currentAnswer.source}
                    </span>
                    {restoredFromCache?.createdAt && (
                      <span className="cm-pill font-label text-label-xs cm-muted">
                        Saved {relativeDate(restoredFromCache.createdAt)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-md">
                    <button
                      type="button"
                      disabled={searching}
                      onClick={() => void handleExplore(queryText || currentAnswer.title)}
                      className="cm-btn cm-btn-secondary !min-h-[34px] !py-xs !px-md font-label text-label-xs"
                    >
                      {searching ? "Regenerating…" : "Regenerate Fresh Answer"}
                    </button>
                    <a
                      href={currentAnswer.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-label text-label-md cm-ink hover:underline"
                    >
                      Verify on Wikipedia / Further Reading →
                    </a>
                  </div>
                </div>
              </article>
            )}
          </div>

          <aside className="cm-card p-2xl flex flex-col gap-md">
            {(() => {
              const seen = new Set();
              const cleanHistory = history.filter((item) => {
                const tier = String(item.tier || "").toLowerCase();
                if (tier.includes("offline") || tier.includes("fallback")) return false;
                const key = String(item.question || "").trim().toLowerCase();
                if (!key || seen.has(key)) return false;
                seen.add(key);
                return true;
              });
              const qFilter = historySearch.trim().toLowerCase();
              const filteredHistory = cleanHistory.filter((item) => {
                if (!qFilter) return true;
                const haystack = [
                  item.question,
                  item.source,
                  item.tier,
                  item.answer?.title,
                  item.answer?.domain,
                  item.answer?.eli5,
                  item.answer?.technical,
                  ...(Array.isArray(item.answer?.steps) ? item.answer.steps : []),
                  ...(Array.isArray(item.answer?.keyTakeaways) ? item.answer.keyTakeaways : []),
                ]
                  .filter(Boolean)
                  .join(" ")
                  .toLowerCase();
                return haystack.includes(qFilter);
              });
              const pageSize = 5;
              const totalPages = Math.max(1, Math.ceil(filteredHistory.length / pageSize));
              const safePage = Math.min(historyPage, totalPages);
              const pagedHistory = filteredHistory.slice((safePage - 1) * pageSize, safePage * pageSize);

              return (
                <>
                  <div className="flex items-center justify-between gap-sm">
                    <div className="flex items-center gap-xs">
                      <h2 className="font-headline text-headline-md font-bold cm-text">
                        Recent searches
                      </h2>
                      <span className="cm-pill font-label text-label-xs cm-muted">
                        {cleanHistory.length}
                      </span>
                    </div>
                    {cleanHistory.length > 0 && !confirmClearHistory && (
                      <button
                        type="button"
                        onClick={() => setConfirmClearHistory(true)}
                        className="font-label text-label-xs cm-muted hover:cm-danger-ink cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                    {confirmClearHistory && (
                      <div className="flex items-center gap-xs">
                        <button
                          type="button"
                          onClick={() => void handleClearAllHistory()}
                          className="font-label text-label-xs cm-danger-ink font-semibold hover:underline cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearHistory(false)}
                          className="font-label text-label-xs cm-muted hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  {cleanHistory.length === 0 ? (
                    <p className="font-body text-body-md cm-muted">
                      Your search history will build your personal knowledge graph here.
                    </p>
                  ) : (
                    <>
                      <div className="relative flex items-center">
                        <input
                          type="text"
                          value={historySearch}
                          onChange={(e) => {
                            setHistorySearch(e.target.value);
                            setHistoryPage(1);
                          }}
                          placeholder="Filter recent searches…"
                          aria-label="Filter recent searches"
                          className="cm-input !min-h-[38px] !pr-9 text-body-sm w-full"
                        />
                        {historySearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setHistorySearch("");
                              setHistoryPage(1);
                            }}
                            aria-label="Clear search filter"
                            className="absolute right-2 px-1 font-label text-body-lg cm-muted hover:cm-text cursor-pointer"
                          >
                            ×
                          </button>
                        )}
                      </div>

                      {pagedHistory.length === 0 ? (
                        <p className="font-body text-body-sm cm-muted py-sm">
                          No matching recent searches.
                        </p>
                      ) : (
                        <ul className="flex flex-col gap-sm">
                          {pagedHistory.map((item) => (
                            <li key={item.id} className="group relative">
                              <button
                                type="button"
                                onClick={() => handleRestoreHistory(item)}
                                className="w-full text-left p-md pr-9 rounded-sm cm-surface-2 border cm-border hover:[border-color:var(--primary)] cursor-pointer"
                              >
                                <p className="font-label text-label-md cm-text truncate">
                                  {item.question}
                                </p>
                                <div className="flex items-center justify-between gap-xs mt-xs">
                                  <p className="font-label text-label-sm cm-muted">
                                    {relativeDate(item.createdAt)}
                                  </p>
                                  {item.answer?.title && (
                                    <span className="font-label text-label-xs cm-ink">
                                      Cached
                                    </span>
                                  )}
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => void handleDeleteHistoryItem(item.id, e)}
                                aria-label={`Delete ${item.question}`}
                                title="Delete search"
                                className="absolute right-2 top-2 px-1.5 py-0.5 rounded-sm font-label text-body-md cm-muted opacity-0 group-hover:opacity-100 focus:opacity-100 hover:cm-danger-ink transition-opacity cursor-pointer"
                              >
                                ×
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      {totalPages > 1 && (
                        <div className="flex items-center justify-between gap-sm pt-xs">
                          <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                            className="cm-btn cm-btn-secondary !min-h-[32px] !px-sm font-label text-label-xs disabled:opacity-50"
                          >
                            Prev
                          </button>
                          <span className="font-label text-label-xs cm-muted">
                            Page {safePage} / {totalPages}
                          </span>
                          <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() => setHistoryPage((p) => Math.min(totalPages, p + 1))}
                            className="cm-btn cm-btn-secondary !min-h-[32px] !px-sm font-label text-label-xs disabled:opacity-50"
                          >
                            Next
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </>
              );
            })()}
          </aside>
        </div>
      )}

      {tab === "syllabus" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <div className="lg:col-span-2 flex flex-col gap-2xl">
            <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-md">
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <div>
                  <h2 className="font-headline text-headline-md font-bold cm-text">
                    Upload or paste your syllabus
                  </h2>
                  <p className="font-body text-body-md cm-muted">
                    CareerMitra identifies subjects, chapters, topics, and subtopics to build a daily study plan with courses and concept videos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSyllabusText(SAMPLE_SYLLABUS)}
                  className="cm-pill cursor-pointer hover:[border-color:var(--primary)] font-label text-label-sm cm-text"
                >
                  Load example syllabus
                </button>
              </div>

              <form onSubmit={handleAddSyllabus} className="flex flex-col gap-md">
                <div className="flex flex-wrap items-center gap-sm">
                  <label className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-md cursor-pointer">
                    <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                      upload_file
                    </span>
                    <span>Upload syllabus (.txt, .md, .pdf)</span>
                    <input
                      type="file"
                      accept=".txt,.md,.csv,.json,.pdf"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </label>
                  {uploadedFileName && (
                    <span className="cm-pill font-label text-label-sm cm-text">
                      Loaded: {uploadedFileName}
                    </span>
                  )}
                </div>

                <textarea
                  rows={6}
                  className="cm-input"
                  placeholder={"Subject: Computer Science\nUnit 1: Arrays & Pointers\n- Arrays: indexing, traversal, two-pointer problems\n- Linked Lists: singly linked list, cycle detection"}
                  value={syllabusText}
                  onChange={(e) => setSyllabusText(e.target.value)}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
                  <div>
                    <label className="cm-label" htmlFor="syl-exam-date">
                      Exam / target date (optional)
                    </label>
                    <input
                      id="syl-exam-date"
                      type="date"
                      className="cm-input"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="cm-label" htmlFor="syl-daily-mins">
                      Available time / day
                    </label>
                    <select
                      id="syl-daily-mins"
                      className="cm-input"
                      value={dailyMinutes}
                      onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    >
                      <option value={30}>30 mins / day</option>
                      <option value={45}>45 mins / day</option>
                      <option value={60}>1 hour / day</option>
                      <option value={90}>1.5 hours / day</option>
                      <option value={120}>2 hours / day</option>
                      <option value={180}>3 hours / day</option>
                    </select>
                  </div>
                  <div>
                    <label className="cm-label" htmlFor="syl-focus">
                      Focus / weak area note
                    </label>
                    <input
                      id="syl-focus"
                      type="text"
                      className="cm-input"
                      placeholder="e.g. Recursion feels tough"
                      value={focusNote}
                      onChange={(e) => setFocusNote(e.target.value)}
                    />
                  </div>
                </div>

                {syllabusError && (
                  <p className="font-body text-body-md cm-danger-ink">{syllabusError}</p>
                )}

                <div className="flex flex-wrap items-center gap-sm">
                  <button type="submit" disabled={buildingPlan} className="cm-btn cm-btn-primary">
                    {buildingPlan ? "Analyzing syllabus & building plan…" : "Generate study plan"}
                  </button>
                  {topics.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTab("quiz")}
                      className="cm-btn cm-btn-secondary"
                    >
                      Take syllabus quiz →
                    </button>
                  )}
                </div>
              </form>
            </section>

            {loadingLearn ? (
              <div className="cm-card p-2xl">
                <p className="font-body text-body-md cm-muted">Loading your syllabus & study plan…</p>
              </div>
            ) : studyPlan && (studyPlan.dailyPlan || []).length > 0 ? (
              <section className="cm-card p-2xl flex flex-col gap-lg">
                <div className="flex flex-wrap items-start justify-between gap-md">
                  <div>
                    <h2 className="font-headline text-headline-md font-bold cm-text">
                      Daily Study Roadmap
                    </h2>
                    <p className="font-body text-body-md cm-muted mt-xs">
                      {studyPlan.roadmapSummary}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-sm">
                    <span className="cm-pill cm-primary-soft cm-on-primary-soft font-label text-label-sm">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        auto_awesome
                      </span>
                      <span>AI Pacing: {planStats.aiProgress.pacingStatus || "On Track"}</span>
                    </span>
                    <span className="cm-pill font-mono text-label-sm cm-text">
                      {planStats.doneTopics}/{planStats.totalTopics} topics ({planStats.pct}%)
                    </span>
                    <span className="cm-pill font-mono text-label-sm cm-text">
                      {planStats.doneTasks}/{planStats.totalTasks} verified tasks
                    </span>
                    {planStats.weakCount > 0 && (
                      <span className="cm-pill font-label text-label-sm cm-warning-ink">
                        {planStats.weakCount} to revisit
                      </span>
                    )}
                  </div>
                </div>

                {/* AI-Determined Daily Progress & Pacing */}
                <div className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-md">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-lg">
                    <div className="flex flex-col gap-xs">
                      <div className="flex items-center justify-between gap-sm">
                        <span className="font-label text-label-sm cm-text">
                          Today&apos;s AI Progress Target
                        </span>
                        <span className="font-mono text-label-sm cm-ink font-semibold cm-num">
                          {planStats.aiProgress.dailyProgressPercent}% ({planStats.aiProgress.tasksCompletedToday}/
                          {planStats.aiProgress.tasksTargetToday} tasks · {planStats.aiProgress.dailyCompletedMinutes}/
                          {planStats.aiProgress.dailyTargetMinutes} min)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full cm-surface border cm-border overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${planStats.aiProgress.dailyProgressPercent}%`,
                            backgroundColor: "#8B5CF6",
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-xs">
                      <div className="flex items-center justify-between gap-sm">
                        <span className="font-label text-label-sm cm-text">
                          Overall Syllabus Completion
                        </span>
                        <span className="font-mono text-label-sm cm-text font-semibold cm-num">
                          {planStats.pct}% verified
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full cm-surface border cm-border overflow-hidden">
                        <div
                          className="h-full rounded-full cm-primary transition-all duration-300"
                          style={{ width: `${planStats.pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-sm pt-xs border-t cm-border">
                    <p className="font-body text-body-sm cm-muted">
                      {evaluatingProgress ? "Recalculating AI pacing…" : planStats.aiProgress.paceSummary}
                    </p>
                    {planStats.aiProgress.nextFocusTopic && (
                      <span className="font-label text-label-sm cm-ink shrink-0">
                        Next focus: {planStats.aiProgress.nextFocusTopic}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-md">
                  {(studyPlan.dailyPlan || []).map((day) => (
                    <div key={day.day} className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-sm">
                      <div className="flex flex-wrap items-center justify-between gap-sm">
                        <h3 className="font-headline text-headline-sm font-bold cm-text">
                          Day {day.day} {day.date ? `· ${day.date}` : ""}
                        </h3>
                        <span className="font-label text-label-sm cm-muted">
                          ~{day.totalMinutes || 45} mins
                        </span>
                      </div>
                      <ul className="flex flex-col gap-sm">
                        {(day.tasks || []).map((task) => {
                          const linkedTopic = findTopicForTask(task);
                          const isVerified = Boolean(task.done);
                          return (
                            <li
                              key={task.id}
                              className="p-md rounded-sm cm-surface border cm-border flex flex-col sm:flex-row sm:items-center justify-between gap-md"
                            >
                              <div className="flex items-start gap-sm min-w-0 flex-1">
                                <span
                                  className={`material-symbols-outlined text-headline-md mt-0.5 shrink-0 ${
                                    isVerified ? "cm-success-ink" : "cm-muted"
                                  }`}
                                  data-fill={isVerified ? "1" : undefined}
                                  aria-hidden="true"
                                >
                                  {isVerified ? "check_circle" : "radio_button_unchecked"}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <span
                                    className={`font-body text-body-md ${
                                      isVerified ? "line-through cm-muted" : "cm-text font-medium"
                                    }`}
                                  >
                                    {task.taskTitle}
                                  </span>
                                  <div className="flex flex-wrap items-center gap-xs mt-1">
                                    <span className="font-label text-label-sm cm-muted">
                                      {task.subject} · {task.minutes} min
                                    </span>
                                    <span
                                      className={`cm-pill !py-0 !px-xs font-label text-label-sm ${
                                        isVerified ? "cm-success-ink" : "cm-muted"
                                      }`}
                                    >
                                      {isVerified
                                        ? `Completed${task.verifiedScore ? ` (${task.verifiedScore})` : ""}`
                                        : "Pending AI check"}
                                    </span>
                                    {task.isRevision && (
                                      <span className="cm-pill !py-0 !px-xs font-label text-label-sm cm-warning-ink">
                                        Revisit weak area
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-xs shrink-0">
                                {linkedTopic && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveTopic(linkedTopic);
                                      setDoubtReply("");
                                    }}
                                    className="cm-btn cm-btn-secondary !min-h-[36px] !py-xs !px-md font-label text-label-sm"
                                  >
                                    Study Guide
                                  </button>
                                )}
                                {!isVerified && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setValidatingTask({
                                        dayNumber: day.day,
                                        task,
                                        topic: linkedTopic,
                                      })
                                    }
                                    className="cm-btn cm-btn-primary !min-h-[36px] !py-xs !px-md font-label text-label-sm"
                                  >
                                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                      verified
                                    </span>
                                    <span>Verify / Validate Progress</span>
                                  </button>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="flex flex-col gap-md">
              <h2 className="font-headline text-headline-md font-bold cm-text">
                Syllabus Topics &amp; Subtopics ({topics.length})
              </h2>
              {topics.length === 0 ? (
                <div className="cm-card p-2xl">
                  <p className="font-body text-body-md cm-muted">
                    No syllabus topics added yet. Upload or paste your syllabus above to generate a structured roadmap, course picks, and concept videos.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-lg">
                  {groupedSyllabus.map(([subjectName, subjectTopics]) => (
                    <div key={subjectName} className="flex flex-col gap-sm">
                      <h3 className="font-label text-label-lg uppercase tracking-wider cm-muted">
                        {subjectName} ({subjectTopics.length})
                      </h3>
                      {subjectTopics.map((topic) => (
                        <div
                          key={topic.id}
                          className={`cm-card p-lg flex flex-col gap-sm border ${
                            activeTopic?.id === topic.id
                              ? "border-[color:var(--primary)]"
                              : "cm-border"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-md">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTopic(topic);
                                setDoubtReply("");
                              }}
                              className="text-left min-w-0 flex-1"
                            >
                              <div className="flex flex-wrap items-center gap-xs mb-xs">
                                {topic.chapter && (
                                  <span className="font-label text-label-sm cm-muted">
                                    {topic.chapter}
                                  </span>
                                )}
                                {topic.needsRevision && (
                                  <span className="cm-pill !py-0 !px-sm font-label text-label-sm cm-warning-ink">
                                    Needs revision
                                  </span>
                                )}
                              </div>
                              <p className="font-headline text-headline-sm font-bold cm-text">
                                {topic.title}
                              </p>
                              <p className="font-body text-body-md cm-muted">
                                Est. {topic.estimatedMinutes || topic.minutes || 45} mins · Click for lesson, courses &amp; videos
                              </p>
                            </button>

                            <div className="flex flex-wrap items-center gap-xs">
                              <span
                                title="AI-assigned difficulty"
                                className="cm-pill font-label text-label-sm"
                              >
                                {topic.difficulty || "Medium"}
                              </span>
                              <span
                                title="AI-monitored progress"
                                className="cm-pill font-label text-label-sm"
                              >
                                {topic.status}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleDeleteTopic(topic.id)}
                                aria-label={`Remove ${topic.title}`}
                                className="cm-muted hover:[color:var(--danger)] p-xs"
                              >
                                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                                  delete
                                </span>
                              </button>
                            </div>
                          </div>

                          {Array.isArray(topic.subtopics) && topic.subtopics.length > 0 && (
                            <div className="flex flex-wrap gap-xs pt-xs border-t cm-border">
                              {topic.subtopics.map((sub) => (
                                <span
                                  key={sub}
                                  className="px-sm py-0.5 rounded-sm cm-surface-2 border cm-border font-label text-label-sm cm-muted"
                                >
                                  {sub}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="cm-card p-2xl flex flex-col gap-lg sticky top-24">
            <h2 className="font-headline text-headline-md font-bold cm-text">
              {activeTopic ? `${activeTopic.title} · Study Guide` : "Study Guide, Courses & Videos"}
            </h2>
            {activeTopic && activeStudyGuide ? (
              <>
                <div className="flex flex-wrap gap-xs">
                  {activeTopic.subject && (
                    <span className="cm-pill font-label text-label-sm">{activeTopic.subject}</span>
                  )}
                  <span className="cm-pill font-label text-label-sm">
                    {activeTopic.difficulty || "Medium"}
                  </span>
                  <span className="cm-pill font-label text-label-sm">
                    {activeTopic.status}
                  </span>
                </div>

                {activeStudyGuide.overview && (
                  <div className="flex flex-col gap-xs">
                    <p className="font-label text-label-sm cm-muted uppercase tracking-wider">
                      Overview
                    </p>
                    <p className="font-body text-body-md cm-text leading-relaxed">
                      {activeStudyGuide.overview}
                    </p>
                  </div>
                )}

                {Array.isArray(activeTopic.prerequisites) && activeTopic.prerequisites.length > 0 && (
                  <div className="p-md rounded-sm cm-surface-2 border cm-border">
                    <p className="font-label text-label-sm cm-muted">Prerequisites</p>
                    <p className="font-body text-body-md cm-text mt-xs">
                      {activeTopic.prerequisites.join(" → ")}
                    </p>
                  </div>
                )}

                {activeStudyGuide.keyConcepts.length > 0 && (
                  <div className="flex flex-col gap-sm">
                    <p className="font-label text-label-sm cm-muted uppercase tracking-wider">
                      Key concepts
                    </p>
                    <div className="flex flex-col gap-xs">
                      {activeStudyGuide.keyConcepts.map((concept, idx) => (
                        <div
                          key={`${concept.title}-${idx}`}
                          className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs"
                        >
                          <p className="font-label text-label-md font-semibold cm-text">
                            {concept.title}
                          </p>
                          {concept.explanation && (
                            <p className="font-body text-body-sm cm-muted">
                              {concept.explanation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeStudyGuide.coreTakeaways.length > 0 && (
                  <div className="flex flex-col gap-xs">
                    <p className="font-label text-label-sm cm-muted uppercase tracking-wider">
                      Core takeaways
                    </p>
                    <ul className="flex flex-col gap-xs font-body text-body-md cm-text list-disc pl-lg">
                      {activeStudyGuide.coreTakeaways.map((kp, idx) => (
                        <li key={`${kp}-${idx}`}>{kp}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeStudyGuide.studyTips && (
                  <div className="p-md rounded-sm cm-primary-soft border border-[color:var(--primary)]">
                    <p className="font-label text-label-sm cm-on-primary-soft font-semibold">
                      Study tip
                    </p>
                    <p className="font-body text-body-sm cm-text mt-xs">
                      {activeStudyGuide.studyTips}
                    </p>
                  </div>
                )}

                {Array.isArray(activeTopic.recommendedCourses) &&
                  activeTopic.recommendedCourses.length > 0 && (
                    <div className="flex flex-col gap-sm pt-sm border-t cm-border">
                      <p className="font-label text-label-sm cm-muted uppercase tracking-wider">
                        Recommended courses
                      </p>
                      {activeTopic.recommendedCourses.map((course, idx) => (
                        <a
                          key={`${course.title}-${idx}`}
                          href={course.url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-md rounded-sm cm-surface-2 border cm-border hover:[border-color:var(--primary)] flex flex-col gap-xs"
                        >
                          <div className="flex items-center justify-between gap-sm">
                            <span className="font-label text-label-md cm-ink">{course.title}</span>
                            {course.free && (
                              <span className="cm-pill !py-0 !px-xs font-label text-label-sm cm-success-ink">
                                Free
                              </span>
                            )}
                          </div>
                          <span className="font-body text-body-sm cm-muted">{course.reason}</span>
                        </a>
                      ))}
                    </div>
                  )}

                {Array.isArray(activeTopic.recommendedVideos) &&
                  activeTopic.recommendedVideos.length > 0 && (
                    <div className="flex flex-col gap-sm pt-sm border-t cm-border">
                      <p className="font-label text-label-sm cm-muted uppercase tracking-wider">
                        Concept-explanation videos
                      </p>
                      {activeTopic.recommendedVideos.map((vid, idx) => (
                        <a
                          key={`${vid.title}-${idx}`}
                          href={vid.url}
                          target="_blank"
                          rel="noreferrer"
                          className="p-md rounded-sm cm-surface-2 border cm-border hover:[border-color:var(--primary)] flex flex-col gap-xs"
                        >
                          <span className="font-label text-label-md cm-text">{vid.title}</span>
                          <span className="font-label text-label-sm cm-muted">
                            {vid.channel} · {vid.duration || "10–20 min"}
                          </span>
                          {vid.focus && (
                            <span className="font-body text-body-sm cm-muted">{vid.focus}</span>
                          )}
                        </a>
                      ))}
                    </div>
                  )}

                <form onSubmit={handleAskDoubt} className="flex flex-col gap-sm pt-sm border-t cm-border">
                  <label className="cm-label" htmlFor="doubt-input">
                    Ask a doubt mid-lesson
                  </label>
                  <input
                    id="doubt-input"
                    type="text"
                    className="cm-input"
                    placeholder={`Ask about ${activeTopic.title}…`}
                    value={doubtText}
                    onChange={(e) => setDoubtText(e.target.value)}
                  />
                  <button type="submit" disabled={askingDoubt} className="cm-btn cm-btn-secondary">
                    {askingDoubt ? "Thinking…" : "Ask doubt"}
                  </button>
                </form>
                {doubtReply && (
                  <div className="p-md rounded-sm cm-surface-2 border cm-border font-body text-body-md cm-text">
                    {doubtReply}
                  </div>
                )}
              </>
            ) : (
              <p className="font-body text-body-md cm-muted">
                Select any topic from your syllabus to inspect subtopics, prerequisites, recommended external courses, concept videos, and ask doubts.
              </p>
            )}
          </aside>
        </div>
      )}

      {tab === "quiz" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <div className="lg:col-span-2 cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
            {topics.length === 0 ? (
              <div className="flex flex-col items-center text-center gap-md py-lg">
                <span className="material-symbols-outlined text-[48px] cm-muted" aria-hidden="true">
                  menu_book
                </span>
                <h2 className="font-headline text-headline-md font-bold cm-text">
                  Upload your syllabus to unlock adaptive quizzes
                </h2>
                <p className="font-body text-body-md cm-muted max-w-md">
                  Quiz questions are generated strictly from your syllabus topics and target weak or unstudied areas.
                </p>
                <button
                  type="button"
                  onClick={() => setTab("syllabus")}
                  className="cm-btn cm-btn-primary"
                >
                  Go to Syllabus
                </button>
              </div>
            ) : quizQuestions.length === 0 ? (
              <div className="flex flex-col items-center text-center gap-md py-lg">
                <span className="material-symbols-outlined text-[48px] cm-ink" aria-hidden="true">
                  quiz
                </span>
                <h2 className="font-headline text-headline-md font-bold cm-text">
                  Adaptive Syllabus Quiz Ready
                </h2>
                <p className="font-body text-body-md cm-muted max-w-lg">
                  Generates mixed-difficulty questions strictly from your {topics.length} syllabus topics — prioritizing weak areas, topics marked Hard, and topics not yet studied.
                </p>
                <button
                  type="button"
                  disabled={generatingQuiz}
                  onClick={() => void startAdaptiveQuiz()}
                  className="cm-btn cm-btn-primary"
                >
                  {generatingQuiz ? "Generating syllabus quiz…" : "Start syllabus quiz"}
                </button>
              </div>
            ) : !quizDone ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <div className="flex flex-wrap items-center gap-xs">
                    <span className="cm-pill font-label text-label-sm">
                      {quizQuestions[quizIdx].topicTitle}
                    </span>
                    <span className="cm-pill font-label text-label-sm">
                      {quizQuestions[quizIdx].difficulty}
                    </span>
                    {quizQuestions[quizIdx].targetReason && (
                      <span className="cm-pill font-label text-label-sm cm-warning-ink">
                        {quizQuestions[quizIdx].targetReason}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-label-md cm-muted">
                    Question {quizIdx + 1} of {quizQuestions.length}
                  </span>
                </div>

                <h2 className="font-headline text-headline-md font-bold cm-text">
                  {quizQuestions[quizIdx].question}
                </h2>

                <div className="flex flex-col gap-sm">
                  {(quizQuestions[quizIdx].options || []).map((opt, idx) => {
                    const isPicked = selectedOption === idx;
                    const isRight = idx === quizQuestions[quizIdx].correctIndex;
                    const revealed = selectedOption !== null;
                    let extraCls = "cm-btn-secondary";
                    if (revealed && isRight) {
                      extraCls = "cm-primary-soft border-[color:var(--primary)]";
                    } else if (revealed && isPicked && !isRight) {
                      extraCls = "border-[color:var(--danger)] cm-danger-ink";
                    }
                    return (
                      <button
                        key={`${idx}-${opt}`}
                        type="button"
                        disabled={revealed}
                        onClick={() => handleSelectOption(idx)}
                        className={`cm-btn ${extraCls} w-full justify-start text-left`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-sm">
                    <p
                      className={`font-label text-label-md ${
                        selectedOption === quizQuestions[quizIdx].correctIndex
                          ? "cm-success-ink"
                          : "cm-danger-ink"
                      }`}
                    >
                      {selectedOption === quizQuestions[quizIdx].correctIndex
                        ? "Correct!"
                        : `Not quite — Correct answer: ${
                            quizQuestions[quizIdx].options[quizQuestions[quizIdx].correctIndex]
                          }`}
                    </p>
                    <p className="font-body text-body-md cm-text">
                      {quizQuestions[quizIdx].explanation}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleNextQuizStep()}
                      className="cm-btn cm-btn-primary self-start mt-xs"
                    >
                      {quizIdx + 1 < quizQuestions.length
                        ? "Next question →"
                        : "Finish & update study plan"}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col gap-lg">
                <div className="flex flex-col items-center text-center gap-sm py-md">
                  <span className="material-symbols-outlined text-[48px] cm-success-ink" aria-hidden="true">
                    check_circle
                  </span>
                  <h2 className="font-headline text-headline-lg font-bold cm-text">
                    Score: {quizAnswers.filter((a) => a.isCorrect).length} / {quizAnswers.length}
                  </h2>
                  <p className="font-body text-body-md cm-muted">
                    Results have been fed back into your study plan so any missed topics are scheduled for revision.
                  </p>
                </div>

                <div className="flex flex-col gap-sm">
                  {quizAnswers.map((ans, idx) => (
                    <div
                      key={idx}
                      className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs"
                    >
                      <div className="flex items-center justify-between gap-sm">
                        <span className="font-label text-label-sm cm-muted">
                          {ans.topicTitle} · {ans.difficulty}
                        </span>
                        <span
                          className={`font-label text-label-sm ${
                            ans.isCorrect ? "cm-success-ink" : "cm-danger-ink"
                          }`}
                        >
                          {ans.isCorrect ? "Correct" : "Needs revision"}
                        </span>
                      </div>
                      <p className="font-label text-label-md cm-text">{ans.question}</p>
                      <p className="font-body text-body-sm cm-muted">
                        <strong>Answer:</strong> {ans.options[ans.correctIndex]} — {ans.explanation}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-sm">
                  <button
                    type="button"
                    disabled={generatingQuiz}
                    onClick={() => void startAdaptiveQuiz()}
                    className="cm-btn cm-btn-primary"
                  >
                    {generatingQuiz ? "Generating…" : "Generate next adaptive quiz"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("syllabus")}
                    className="cm-btn cm-btn-secondary"
                  >
                    View updated study plan
                  </button>
                </div>
              </div>
            )}
          </div>

          <aside className="cm-card p-2xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">Score history</h2>
            {quizHistory.length === 0 ? (
              <p className="font-body text-body-md cm-muted">Complete a syllabus quiz to track scores.</p>
            ) : (
              <ul className="flex flex-col gap-sm">
                {quizHistory.map((h) => (
                  <li key={h.id} className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs">
                    <div className="flex justify-between">
                      <span className="font-mono font-bold cm-text">
                        {h.score}/{h.total}
                      </span>
                      <span className="font-label text-label-sm cm-muted">
                        {relativeDate(h.createdAt)}
                      </span>
                    </div>
                    {Array.isArray(h.missedTopics) && h.missedTopics.length > 0 && (
                      <p className="font-label text-label-sm cm-warning-ink">
                        Revisit: {h.missedTopics.join(", ")}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}

      {tab === "courses" && (
        <section className="flex flex-col gap-lg">
          <div>
            <h2 className="font-headline text-headline-md font-bold cm-text">Courses</h2>
            <p className="font-body text-body-md cm-muted mt-xs">
              Courses are structured learning paths made of lessons, practice, and a clear outcome. Verified courses can become opportunities and teach skills through completion.
            </p>
          </div>
          {myCourses.length === 0 ? (
            <div className="cm-card p-2xl">
              <p className="font-body text-body-md cm-muted">
                No published courses yet. You can create one for admin verification.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
              {myCourses.map((course) => (
                <article
                  key={course.id}
                  onClick={() => setSelectedCourse(course)}
                  className="cm-card p-lg flex flex-col gap-sm cursor-pointer hover:border-[color:var(--primary)] transition-colors"
                >
                  <div className="flex items-start justify-between gap-md">
                    <h3 className="font-headline text-headline-sm font-bold cm-text">{course.title}</h3>
                    <span className="cm-pill font-label text-label-sm">
                      {course.level || "Beginner"}
                    </span>
                  </div>
                  <p className="font-label text-label-sm cm-muted">
                    {course.category || "General"} ·{" "}
                    {course.status === "verified" ? "Verified" : "Pending verification"}
                  </p>
                  <p className="font-body text-body-md cm-muted">
                    {course.description || "A structured path with lessons and practice."}
                  </p>
                  {course.learningOutcomes?.length > 0 && (
                    <p className="font-body text-body-sm cm-muted">
                      <strong className="cm-text">You will learn:</strong>{" "}
                      {course.learningOutcomes.join(", ")}
                    </p>
                  )}
                  {course.prerequisites?.length > 0 && (
                    <p className="font-body text-body-sm cm-muted">
                      <strong className="cm-text">Prerequisites:</strong>{" "}
                      {course.prerequisites.join(", ")}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {selectedCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-lg"
          onClick={() => setSelectedCourse(null)}
        >
          <div
            className="cm-card w-full max-w-md p-xl flex flex-col gap-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-sm">
              <div>
                <span className="cm-pill font-label text-label-sm mb-xs inline-block">
                  {selectedCourse.level || "Beginner"} · {selectedCourse.category || "General"}
                </span>
                <h3 className="font-headline text-headline-md font-bold cm-text">
                  {selectedCourse.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="cm-btn cm-btn-secondary cm-btn-sm"
                aria-label="Close course modal"
              >
                <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <p className="font-body text-body-md cm-muted">
              {selectedCourse.description || "A structured path with lessons and practice."}
            </p>
            {selectedCourse.learningOutcomes?.length > 0 && (
              <p className="font-body text-body-sm cm-muted">
                <strong className="cm-text">You will learn:</strong>{" "}
                {selectedCourse.learningOutcomes.join(", ")}
              </p>
            )}
            <div className="flex items-center justify-end gap-sm pt-sm border-t cm-border">
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="cm-btn cm-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(registeredCourseIds[selectedCourse.id])}
                onClick={() => {
                  setRegisteredCourseIds((prev) => ({ ...prev, [selectedCourse.id]: true }));
                }}
                className="cm-btn cm-btn-primary"
              >
                {registeredCourseIds[selectedCourse.id] ? "Registered ✓" : "Register to this course"}
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "create-course" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <section className="lg:col-span-2 cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
            <div>
              <h2 className="font-headline text-headline-md font-bold cm-text">
                Submit a course for verification
              </h2>
              <p className="font-body text-body-md cm-muted mt-xs">
                A course is a structured set of lessons and practice that leads to a stated outcome. Add enough detail that a beginner knows what they will learn, what they need first, and what they can do afterward.
              </p>
            </div>
            <form onSubmit={handleCreateCourse} className="flex flex-col gap-md">
              <div>
                <label className="cm-label" htmlFor="course-title">
                  Course title
                </label>
                <input
                  id="course-title"
                  type="text"
                  className="cm-input"
                  placeholder="e.g. Practical React Hooks"
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="cm-label" htmlFor="course-cat">
                  Topic / Category
                </label>
                <input
                  id="course-cat"
                  type="text"
                  className="cm-input"
                  value={courseCategory}
                  onChange={(e) => setCourseCategory(e.target.value)}
                />
              </div>
              <div>
                <label className="cm-label" htmlFor="course-level">
                  Learner level
                </label>
                <select
                  id="course-level"
                  className="cm-input"
                  value={courseLevel}
                  onChange={(e) => setCourseLevel(e.target.value)}
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
              <div>
                <label className="cm-label" htmlFor="course-desc">
                  Description
                </label>
                <textarea
                  id="course-desc"
                  rows={3}
                  className="cm-input"
                  placeholder="What will learners build or master?"
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                />
              </div>
              <div>
                <label className="cm-label" htmlFor="course-outcomes">
                  Learning outcomes (one per line)
                </label>
                <textarea
                  id="course-outcomes"
                  rows={3}
                  className="cm-input"
                  placeholder={"Build a small React app\nUse state and effects safely"}
                  value={courseOutcomes}
                  onChange={(e) => setCourseOutcomes(e.target.value)}
                />
              </div>
              <div>
                <label className="cm-label" htmlFor="course-prerequisites">
                  Prerequisites (optional)
                </label>
                <textarea
                  id="course-prerequisites"
                  rows={2}
                  className="cm-input"
                  placeholder={"Basic JavaScript\nA code editor"}
                  value={coursePrerequisites}
                  onChange={(e) => setCoursePrerequisites(e.target.value)}
                />
              </div>
              <button type="submit" disabled={savingCourse} className="cm-btn cm-btn-primary self-start">
                {savingCourse ? "Submitting…" : "Submit for verification"}
              </button>
            </form>
          </section>

          <aside className="cm-card p-2xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">Submitted courses</h2>
            {myCourses.length === 0 ? (
              <p className="font-body text-body-md cm-muted">No courses submitted yet.</p>
            ) : (
              <ul className="flex flex-col gap-sm">
                {myCourses.map((c) => (
                  <li key={c.id} className="p-md rounded-sm cm-surface-2 border cm-border">
                    <p className="font-label text-label-md cm-text">{c.title}</p>
                    <span className="cm-pill !py-xs !px-sm font-label text-label-sm cm-warning-ink mt-xs">
                      {c.status === "verified" ? "Verified & Published" : "Pending verification"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}
      {validatingTask && (
        <TaskValidationModal
          task={validatingTask.task}
          topic={validatingTask.topic}
          showToast={showToast}
          onClose={() => setValidatingTask(null)}
          onOpenStudyGuide={(topicObj) => {
            if (topicObj) {
              setActiveTopic(topicObj);
              setDoubtReply("");
            }
          }}
          onValidationPassed={(evalResult) =>
            handleTaskValidationPassed(validatingTask.dayNumber, validatingTask.task, evalResult)
          }
        />
      )}
    </AppShell>
  );
}
