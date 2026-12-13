/**
 * Syllabus-grounded learning engine for CareerMitra.
 * Parses arbitrary syllabi into Subject -> Chapter -> Topic -> Subtopic trees,
 * builds prerequisite-ordered daily study schedules, maps relevant courses &
 * concept videos, answers topic doubts, and generates adaptive quizzes from
 * the user's actual syllabus and performance signals.
 */

const PLATFORM_CATALOG = [
  {
    match: /python|java|c\+\+|c\b|program|algorithm|data structure|array|linked list|tree|graph|recursion|oop|dbms|sql|os|operating system|network|compiler/i,
    courses: [
      { provider: "Harvard CS50 / edX", urlBase: "https://cs50.harvard.edu/", free: true },
      { provider: "NPTEL / IIT", urlBase: "https://nptel.ac.in/courses", free: true },
      { provider: "freeCodeCamp", urlBase: "https://www.freecodecamp.org/learn", free: true },
    ],
    channel: "CS50 / Abdul Bari / freeCodeCamp",
  },
  {
    match: /web|html|css|javascript|typescript|react|node|frontend|backend|api|rest/i,
    courses: [
      { provider: "MDN Curriculum", urlBase: "https://developer.mozilla.org/en-US/docs/Learn", free: true },
      { provider: "The Odin Project", urlBase: "https://www.theodinproject.com/", free: true },
      { provider: "freeCodeCamp", urlBase: "https://www.freecodecamp.org/learn", free: true },
    ],
    channel: "Web Dev Simplified / Traversy Media",
  },
  {
    match: /math|calculus|algebra|matrix|matrices|probability|stat|discrete|geometry|trigonometry|linear/i,
    courses: [
      { provider: "Khan Academy", urlBase: "https://www.khanacademy.org/math", free: true },
      { provider: "MIT OpenCourseWare", urlBase: "https://ocw.mit.edu/search/?q=", free: true },
    ],
    channel: "3Blue1Brown / Khan Academy",
  },
  {
    match: /machine learning|deep learning|ai|neural|nlp|data science|pandas|regression|classification/i,
    courses: [
      { provider: "Fast.ai", urlBase: "https://course.fast.ai/", free: true },
      { provider: "Coursera (Audit Free)", urlBase: "https://www.coursera.org/search?query=", free: true },
      { provider: "Kaggle Learn", urlBase: "https://www.kaggle.com/learn", free: true },
    ],
    channel: "StatQuest / 3Blue1Brown",
  },
  {
    match: /physics|thermo|electro|magnet|optic|quantum|mechanic|kinematic|wave/i,
    courses: [
      { provider: "MIT OpenCourseWare", urlBase: "https://ocw.mit.edu/search/?q=", free: true },
      { provider: "Khan Academy Physics", urlBase: "https://www.khanacademy.org/science/physics", free: true },
      { provider: "NPTEL Physics", urlBase: "https://nptel.ac.in/courses", free: true },
    ],
    channel: "Physics Galaxy / Khan Academy",
  },
  {
    match: /chem|organic|inorganic|mole|acid|reaction|polymer|periodic|electrochem/i,
    courses: [
      { provider: "Khan Academy Chemistry", urlBase: "https://www.khanacademy.org/science/chemistry", free: true },
      { provider: "SWAYAM / NCERT", urlBase: "https://swayam.gov.in/", free: true },
    ],
    channel: "The Organic Chemistry Tutor / Khan Academy",
  },
  {
    match: /bio|cell|genetic|anatomy|physiology|ecolog|botany|zoology|biotech|neet/i,
    courses: [
      { provider: "Khan Academy Biology", urlBase: "https://www.khanacademy.org/science/biology", free: true },
      { provider: "MIT OCW Biology", urlBase: "https://ocw.mit.edu/search/?q=", free: true },
    ],
    channel: "Amoeba Sisters / Ninja Nerd",
  },
  {
    match: /financ|account|tax|invest|econom|market|budget|balance sheet|macro|micro/i,
    courses: [
      { provider: "Zerodha Varsity", urlBase: "https://zerodha.com/varsity/", free: true },
      { provider: "Khan Academy Economics", urlBase: "https://www.khanacademy.org/economics-finance-domain", free: true },
    ],
    channel: "Zerodha Varsity / Khan Academy",
  },
];

const DEFAULT_PLATFORM = {
  courses: [
    { provider: "MIT OpenCourseWare", urlBase: "https://ocw.mit.edu/search/?q=", free: true },
    { provider: "Coursera (Free Audit)", urlBase: "https://www.coursera.org/search?query=", free: true },
    { provider: "SWAYAM / NPTEL", urlBase: "https://swayam.gov.in/", free: true },
  ],
  channel: "CrashCourse / Khan Academy",
};

function pickPlatformGroup(text) {
  for (const entry of PLATFORM_CATALOG) {
    if (entry.match.test(text)) return entry;
  }
  return DEFAULT_PLATFORM;
}

function buildSearchUrl(base, query) {
  if (base.endsWith("?q=") || base.endsWith("?query=")) {
    return `${base}${encodeURIComponent(query)}`;
  }
  return base;
}

function inferDifficulty(title, subtopics = []) {
  const s = `${title} ${subtopics.join(" ")}`.toLowerCase();
  if (
    /dynamic programming|backtracking|red-black|b-tree|quantum|electrodynamic|organic synthesis|multivariable|stochastic|concurrency|distributed|compiler|eigen/i.test(
      s
    ) ||
    subtopics.length >= 5
  ) {
    return "Hard";
  }
  if (
    /intro|basic|fundamental|overview|variable|syntax|definition|history|terminology|getting started/i.test(
      s
    ) &&
    subtopics.length <= 2
  ) {
    return "Easy";
  }
  return "Medium";
}

function estimateMinutes(difficulty, subtopicCount) {
  const base = difficulty === "Hard" ? 65 : difficulty === "Easy" ? 30 : 45;
  return base + Math.min(30, subtopicCount * 8);
}

function buildTopicRecommendations(subject, chapter, title, subtopics) {
  const contextText = `${subject} ${chapter} ${title} ${subtopics.join(" ")}`;
  const group = pickPlatformGroup(contextText);
  const query = `${subject && subject !== "General Studies" ? subject + " " : ""}${title}`.trim();

  const recommendedCourses = group.courses.slice(0, 2).map((c) => ({
    title: `${title} — ${c.provider}`,
    provider: c.provider,
    url: buildSearchUrl(c.urlBase, query),
    free: c.free,
    reason: `Covers ${subtopics.length ? subtopics.slice(0, 2).join(" & ") : title} with structured exercises.`,
  }));

  const videoTopics = subtopics.length > 0 ? [title, subtopics[0]] : [title];
  const recommendedVideos = videoTopics.map((vTopic, idx) => ({
    title: idx === 0 ? `${title}: Core Concept Explained` : `${vTopic} — Worked Examples`,
    channel: group.channel,
    url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${query} ${vTopic} concept explained`)}`,
    duration: idx === 0 ? "15–25 min" : "10–18 min",
    focus: idx === 0 ? `Intuition and foundational mental model for ${title}` : `Step-by-step walkthrough of ${vTopic}`,
  }));

  return { recommendedCourses, recommendedVideos };
}

function cleanLine(line) {
  return line
    .replace(/^[-*•▪◦]+\s*/, "")
    .replace(/^\d+[.)]\s*/, "")
    .trim();
}

function isSubjectHeading(raw) {
  return (
    /^#{1}\s+/.test(raw) ||
    /^(subject|course|paper)\s*[:\-]\s*/i.test(raw) ||
    (/^[A-Z][A-Z0-9\s&/:-]{3,50}$/.test(raw.trim()) && !raw.includes(","))
  );
}

function isChapterHeading(raw) {
  return (
    /^#{2,3}\s+/.test(raw) ||
    /^(unit|chapter|module|section|part|week)\s*\d*\s*[:\-–.]\s*/i.test(raw)
  );
}

/**
 * Extracts readable text from a plain text / markdown / basic PDF File object in browser.
 */
export async function extractSyllabusFileText(file) {
  if (!file) return "";
  const name = (file.name || "").toLowerCase();
  if (!name.endsWith(".pdf")) {
    return await file.text();
  }
  const buffer = await file.arrayBuffer();
  try {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (text) pages.push(text);
    }
    const fullText = pages.join("\n").trim();
    if (fullText.length > 0) return fullText;
  } catch (err) {
    console.warn("[extractSyllabusFileText] pdfjs-dist failed, falling back:", err);
  }
  const bytes = new Uint8Array(buffer);
  const rawLatin = new TextDecoder("latin1").decode(bytes);

  // Extract readable text tokens from PDF text operators (...) Tj and [...] TJ
  const chunks = [];
  const tjRe = /\(([^()\\]{2,200})\)\s*Tj/g;
  let m;
  while ((m = tjRe.exec(rawLatin)) !== null) {
    const cleaned = m[1].replace(/[^\x20-\x7E\n]/g, " ").trim();
    if (cleaned.length >= 2) chunks.push(cleaned);
  }
  const tjArrRe = /\[([^\]]{2,800})\]\s*TJ/g;
  while ((m = tjArrRe.exec(rawLatin)) !== null) {
    const inner = [];
    const partRe = /\(([^()\\]{1,200})\)/g;
    let p;
    while ((p = partRe.exec(m[1])) !== null) {
      inner.push(p[1].replace(/[^\x20-\x7E]/g, " "));
    }
    const joined = inner.join("").replace(/\s+/g, " ").trim();
    if (joined.length >= 3) chunks.push(joined);
  }
  if (chunks.length >= 5) {
    return chunks.join("\n");
  }
  // Fallback: extract printable ASCII sequences from PDF
  const asciiMatches = rawLatin.match(/[A-Za-z0-9][A-Za-z0-9 ,.:;()\-/&]{5,}/g) || [];
  const filtered = asciiMatches.filter(
    (s) => !/^(obj|endobj|stream|endstream|xref|trailer|FlateDecode|Font|Type|Catalog|Pages)$/i.test(s.trim())
  );
  return filtered.join("\n");
}

/**
 * Parses syllabus text into structured Subjects -> Chapters -> Topics -> Subtopics
 * and generates a complete daily study schedule.
 */
export function buildStructuredStudyPlan({
  syllabusText,
  examDate = "",
  dailyMinutes = 60,
  stage = "student",
}) {
  const rawLines = String(syllabusText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let currentSubject = "Core Syllabus";
  let currentChapter = "Unit 1 · Foundations";
  const parsedTopics = [];

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    if (isSubjectHeading(raw)) {
      currentSubject = raw
        .replace(/^#+\s*/, "")
        .replace(/^(subject|course|paper)\s*[:\-]\s*/i, "")
        .trim();
      currentChapter = `${currentSubject} · Core Unit`;
      continue;
    }

    if (isChapterHeading(raw)) {
      const cleanedChap = raw.replace(/^#+\s*/, "").trim();
      // Only split after ':' when it explicitly lists multiple comma/semicolon-separated topics
      const colonIdx = cleanedChap.indexOf(":");
      const rest = colonIdx > 0 ? cleanedChap.slice(colonIdx + 1).trim() : "";
      if (colonIdx > 0 && colonIdx < 32 && (rest.includes(",") || rest.includes(";"))) {
        currentChapter = cleanedChap.slice(0, colonIdx).trim();
        const items = rest.split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
        items.forEach((t) => {
          parsedTopics.push({ subject: currentSubject, chapter: currentChapter, title: t, subtopics: [] });
        });
      } else {
        currentChapter = cleanedChap;
      }
      continue;
    }

    const cleaned = cleanLine(raw);
    if (!cleaned) continue;

    // Check for "Topic: sub1, sub2, sub3" or "Topic (sub1, sub2)"
    const colonMatch = cleaned.match(/^([^:]{3,60}):\s*(.+)$/);
    const parenMatch = !colonMatch && cleaned.match(/^([^(]{3,60})\(([^)]{4,})\)$/);

    if (colonMatch) {
      const topicTitle = colonMatch[1].trim();
      const subtopics = colonMatch[2]
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 1);
      parsedTopics.push({ subject: currentSubject, chapter: currentChapter, title: topicTitle, subtopics });
    } else if (parenMatch) {
      const topicTitle = parenMatch[1].trim();
      const subtopics = parenMatch[2]
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 1);
      parsedTopics.push({ subject: currentSubject, chapter: currentChapter, title: topicTitle, subtopics });
    } else if (cleaned.includes(",") && cleaned.split(",").length >= 2 && cleaned.length > 35) {
      // Comma-separated list of topics on one line
      cleaned
        .split(/[,;]+/)
        .map((s) => cleanLine(s))
        .filter(Boolean)
        .forEach((t) => {
          parsedTopics.push({ subject: currentSubject, chapter: currentChapter, title: t, subtopics: [] });
        });
    } else {
      parsedTopics.push({ subject: currentSubject, chapter: currentChapter, title: cleaned, subtopics: [] });
    }
  }

  // Deduplicate by lowercase title while merging subtopics
  const deduped = [];
  const byKey = new Map();
  for (const item of parsedTopics) {
    const key = item.title.toLowerCase();
    if (byKey.has(key)) {
      const existing = byKey.get(key);
      existing.subtopics = Array.from(new Set([...existing.subtopics, ...item.subtopics]));
    } else {
      const copy = { ...item, subtopics: Array.from(new Set(item.subtopics)) };
      byKey.set(key, copy);
      deduped.push(copy);
    }
  }

  // Enrich each topic with difficulty, prerequisites, lesson notes, courses, and videos
  const topics = deduped.map((item, idx) => {
    const difficulty = inferDifficulty(item.title, item.subtopics);
    const estMins = estimateMinutes(difficulty, item.subtopics.length);
    const prevTopic = idx > 0 && deduped[idx - 1].subject === item.subject ? deduped[idx - 1].title : null;
    const prerequisites = prevTopic ? [prevTopic] : [];
    const { recommendedCourses, recommendedVideos } = buildTopicRecommendations(
      item.subject,
      item.chapter,
      item.title,
      item.subtopics
    );

    const subtopicList = item.subtopics.length
      ? item.subtopics
      : [`Core principles of ${item.title}`, `Worked examples in ${item.title}`, `Common edge cases & exam pitfalls`];

    const overview = `${item.title} (${item.chapter}) covers ${subtopicList.join(", ")}. ${
      prevTopic ? `Build directly on "${prevTopic}" before attempting mixed problems.` : "Start here to establish your foundation."
    }`;
    const keyPoints = subtopicList.map((st, sIdx) =>
      sIdx === 0
        ? `Understand definitions and intuition behind ${st}.`
        : `Work through 2–3 applied problems covering ${st}.`
    );
    const studyGuide = {
      overview,
      keyConcepts: subtopicList.slice(0, 5).map((st, sIdx) => ({
        title: st,
        explanation:
          sIdx === 0
            ? `Foundational concept within ${item.title}: establish core rules, terminology, and mental model for ${st}.`
            : `Core mechanism in ${item.title}: trace how ${st} works step by step and practice boundary cases.`,
      })),
      coreTakeaways: [
        `Master the relationship between ${subtopicList.slice(0, 2).join(" and ")} in ${item.title}.`,
        prevTopic
          ? `Connect ${item.title} back to prerequisite "${prevTopic}".`
          : `Use ${item.title} as a building block for later ${item.chapter} topics.`,
        `Validate understanding with a concept check before moving to the next task.`,
      ],
      studyTips: `Connect "${item.title}" to a concrete example first, then formalize rules across ${subtopicList[0]}.`,
    };

    return {
      order: idx + 1,
      subject: item.subject,
      chapter: item.chapter,
      title: item.title,
      subtopics: subtopicList,
      prerequisites,
      difficulty,
      estimatedMinutes: estMins,
      status: "Not Started",
      needsRevision: false,
      incorrectCount: 0,
      weakScore: 0,
      lessonSummary: overview,
      keyPoints,
      analogy: studyGuide.studyTips,
      studyGuide,
      recommendedCourses,
      recommendedVideos,
      stage,
    };
  });

  // Group into Subject -> Chapter -> Topic hierarchy
  const subjectsMap = new Map();
  for (const t of topics) {
    if (!subjectsMap.has(t.subject)) subjectsMap.set(t.subject, new Map());
    const chapMap = subjectsMap.get(t.subject);
    if (!chapMap.has(t.chapter)) chapMap.set(t.chapter, []);
    chapMap.get(t.chapter).push(t.title);
  }
  const subjects = Array.from(subjectsMap.entries()).map(([name, chapMap]) => ({
    name,
    chapters: Array.from(chapMap.entries()).map(([chapName, topicTitles]) => ({
      name: chapName,
      topicTitles,
    })),
  }));

  const dailyPlan = generateDailyStudySchedule(topics, { examDate, dailyMinutes });

  return {
    subjects,
    topics,
    dailyPlan,
    roadmapSummary: `Structured ${topics.length} syllabus ${topics.length === 1 ? "topic" : "topics"} across ${subjects.length} ${
      subjects.length === 1 ? "subject" : "subjects"
    } into a ${dailyPlan.length}-day study roadmap (${Math.max(20, Number(dailyMinutes) || 60)} min/day).`,
  };
}

/**
 * Generates or re-computes a day-by-day schedule from syllabus topics, respecting
 * exam date, daily study minutes, topic difficulty, and weak/revision flags.
 */
export function generateDailyStudySchedule(topics, { examDate = "", dailyMinutes = 60 } = {}) {
  if (!Array.isArray(topics) || topics.length === 0) return [];
  const budget = Math.max(20, Math.min(360, Number(dailyMinutes) || 60));

  // Prioritize: 1) needsRevision / weak topics first, 2) Not Started / In Progress in prerequisite order, 3) Hard topics get an extra practice block
  const revisionTopics = topics.filter((t) => t.needsRevision || (t.weakScore || 0) > 0);
  const remainingTopics = topics.filter((t) => !t.needsRevision && !(t.weakScore > 0) && t.status !== "Done");

  const taskQueue = [];
  for (const rt of revisionTopics) {
    taskQueue.push({
      id: `rev-${rt.id || rt.title}-${taskQueue.length}`,
      topicId: rt.id || null,
      topicTitle: rt.title,
      subject: rt.subject || "Syllabus",
      chapter: rt.chapter || "Revision",
      taskTitle: `Revisit weak topic: ${rt.title} (review missed concepts & solve 3 problems)`,
      minutes: Math.min(budget, 30),
      difficulty: rt.difficulty || "Medium",
      isRevision: true,
      done: false,
    });
  }

  for (const t of remainingTopics) {
    const mins = t.estimatedMinutes || 45;
    const sub = Array.isArray(t.subtopics) && t.subtopics.length ? t.subtopics : [t.title];
    if (mins > budget && sub.length >= 2) {
      const mid = Math.ceil(sub.length / 2);
      taskQueue.push({
        id: `task-${t.id || t.title}-a-${taskQueue.length}`,
        topicId: t.id || null,
        topicTitle: t.title,
        subject: t.subject || "Syllabus",
        chapter: t.chapter || "Core",
        taskTitle: `Study ${t.title} (Part 1): ${sub.slice(0, mid).join(", ")}`,
        minutes: Math.min(budget, Math.ceil(mins / 2)),
        difficulty: t.difficulty || "Medium",
        isRevision: false,
        done: false,
      });
      taskQueue.push({
        id: `task-${t.id || t.title}-b-${taskQueue.length}`,
        topicId: t.id || null,
        topicTitle: t.title,
        subject: t.subject || "Syllabus",
        chapter: t.chapter || "Core",
        taskTitle: `Practice ${t.title} (Part 2): ${sub.slice(mid).join(", ")} + self-check`,
        minutes: Math.min(budget, Math.floor(mins / 2)),
        difficulty: t.difficulty || "Medium",
        isRevision: false,
        done: false,
      });
    } else {
      taskQueue.push({
        id: `task-${t.id || t.title}-${taskQueue.length}`,
        topicId: t.id || null,
        topicTitle: t.title,
        subject: t.subject || "Syllabus",
        chapter: t.chapter || "Core",
        taskTitle: `Learn & practise ${t.title}: ${sub.slice(0, 3).join(", ")}`,
        minutes: Math.min(budget, mins),
        difficulty: t.difficulty || "Medium",
        isRevision: false,
        done: false,
      });
    }
  }

  // Pack tasks into days up to availableDays (leaving a final revision day before examDate if possible)
  let maxDays = 30;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (examDate) {
    const exam = new Date(examDate);
    if (!Number.isNaN(exam.getTime())) {
      const diff = Math.ceil((exam.getTime() - today.getTime()) / 86400000);
      if (diff >= 1) maxDays = Math.min(60, diff);
    }
  }

  const days = [];
  let currentDay = { day: 1, date: today.toISOString().slice(0, 10), totalMinutes: 0, tasks: [] };

  for (const task of taskQueue) {
    if (
      currentDay.tasks.length > 0 &&
      currentDay.totalMinutes + task.minutes > budget &&
      days.length + 1 < maxDays
    ) {
      days.push(currentDay);
      const nextDate = new Date(today);
      nextDate.setDate(today.getDate() + days.length);
      currentDay = {
        day: days.length + 1,
        date: nextDate.toISOString().slice(0, 10),
        totalMinutes: 0,
        tasks: [],
      };
    }
    currentDay.tasks.push(task);
    currentDay.totalMinutes += task.minutes;
  }
  if (currentDay.tasks.length > 0) days.push(currentDay);

  return days;
}

/**
 * Generates an adaptive quiz strictly from the user's syllabus topics.
 * Prioritizes: weak/missed topics > marked Hard > Not Started > In Progress > Done.
 */
export function generateAdaptiveSyllabusQuiz(topics, quizHistory = [], count = 6) {
  if (!Array.isArray(topics) || topics.length === 0) return [];

  const missedTitles = new Set();
  for (const q of quizHistory) {
    if (Array.isArray(q.missedTopics)) {
      q.missedTopics.forEach((m) => missedTitles.add(String(m).toLowerCase()));
    }
  }

  const ranked = topics
    .map((t) => {
      let priority = 0;
      const reasons = [];
      if (t.needsRevision || (t.incorrectCount || 0) > 0 || missedTitles.has((t.title || "").toLowerCase())) {
        priority += 50 + (t.incorrectCount || 0) * 15;
        reasons.push("Weak area from previous quiz");
      }
      if (t.difficulty === "Hard") {
        priority += 28;
        reasons.push("Marked Hard");
      }
      if (t.status === "Not Started") {
        priority += 22;
        reasons.push("Not yet studied");
      } else if (t.status === "In Progress") {
        priority += 12;
        reasons.push("Currently in progress");
      }
      if (reasons.length === 0) reasons.push("Reinforcement check");
      return { topic: t, priority, targetReason: reasons[0] };
    })
    .sort((a, b) => b.priority - a.priority);

  const selected = [];
  for (let i = 0; i < Math.min(count, Math.max(ranked.length, Math.min(count, ranked.length * 2))); i++) {
    const entry = ranked[i % ranked.length];
    const t = entry.topic;
    const subtopics = Array.isArray(t.subtopics) && t.subtopics.length ? t.subtopics : [t.title];
    const otherTopics = topics.filter((o) => o.title !== t.title).map((o) => o.title);
    const otherSubs = topics
      .filter((o) => o.title !== t.title)
      .flatMap((o) => (Array.isArray(o.subtopics) ? o.subtopics : []))
      .filter((s) => s && !subtopics.includes(s));

    const variant = Math.floor(i / ranked.length);
    const qDifficulty =
      entry.priority >= 40 ? "Hard" : t.difficulty || (i % 3 === 0 ? "Easy" : "Medium");

    if (variant === 0 && subtopics.length >= 1) {
      const targetSub = subtopics[0];
      const distractors = [
        ...otherSubs.slice(0, 3),
        ...otherTopics.slice(0, 3),
        `Unrelated memorization outside ${t.subject || "this syllabus"}`,
        `Skipping ${t.chapter || "foundational"} prerequisites completely`,
      ]
        .filter((d) => d.toLowerCase() !== targetSub.toLowerCase())
        .slice(0, 3);

      const options = [targetSub, ...distractors];
      const correctIdx = i % options.length;
      if (correctIdx !== 0) {
        [options[0], options[correctIdx]] = [options[correctIdx], options[0]];
      }

      selected.push({
        id: `sq-${i}-${Date.now()}`,
        topicId: t.id || t.title,
        topicTitle: t.title,
        subject: t.subject || "Syllabus",
        chapter: t.chapter || "Core",
        difficulty: qDifficulty,
        targetReason: entry.targetReason,
        question: `In your syllabus under "${t.chapter || t.subject}", which key subtopic directly belongs to "${t.title}"?`,
        options,
        correctIndex: correctIdx,
        explanation: `"${targetSub}" is a core component of "${t.title}" (${t.chapter || t.subject}). ${t.lessonSummary || ""}`.trim(),
      });
    } else {
      const prereq = Array.isArray(t.prerequisites) && t.prerequisites.length > 0 ? t.prerequisites[0] : null;
      const correctAns = prereq
        ? `Master "${prereq}" first, then apply ${subtopics[0]}`
        : `Understand ${subtopics[0]} and test with boundary examples`;
      const options = [
        correctAns,
        `Skip ${t.title} entirely until after the exam`,
        `Memorize isolated terms without practicing ${t.chapter || t.subject}`,
        `Only study unrelated topics outside ${t.subject || "the syllabus"}`,
      ];
      const correctIdx = (i + 1) % options.length;
      if (correctIdx !== 0) {
        [options[0], options[correctIdx]] = [options[correctIdx], options[0]];
      }
      selected.push({
        id: `sq-${i}-${Date.now()}`,
        topicId: t.id || t.title,
        topicTitle: t.title,
        subject: t.subject || "Syllabus",
        chapter: t.chapter || "Core",
        difficulty: qDifficulty,
        targetReason: entry.targetReason,
        question: prereq
          ? `To master "${t.title}" effectively in ${t.subject || "your syllabus"}, what is the recommended prerequisite & study sequence?`
          : `Which study strategy directly addresses "${t.title}" (${t.difficulty || "Medium"}) in your syllabus?`,
        options,
        correctIndex: correctIdx,
        explanation: prereq
          ? `"${t.title}" builds on "${prereq}". Reviewing prerequisites first prevents conceptual gaps when solving ${t.title} problems.`
          : `Breaking "${t.title}" into ${subtopics.slice(0, 2).join(" and ")} ensures deep understanding rather than rote recall.`,
      });
    }
  }

  return selected;
}

export function answerTopicDoubtLocally(topic, question) {
  const subs = Array.isArray(topic?.subtopics) && topic.subtopics.length ? topic.subtopics : [topic?.title];
  const prereqs =
    Array.isArray(topic?.prerequisites) && topic.prerequisites.length
      ? `Prerequisite check: make sure you are comfortable with ${topic.prerequisites.join(", ")}.`
      : "";
  return `Regarding "${question}" in ${topic?.title} (${topic?.chapter || topic?.subject || "Syllabus"}): Focus on how this connects to ${subs
    .slice(0, 2)
    .join(" and ")}. ${prereqs} Try writing a small concrete example first, verify the rule or boundary case, and check the recommended concept video below if you want a visual walkthrough.`.trim();
}

/**
 * Ensures any topic object (AI-generated, locally parsed, or legacy Firestore doc)
 * exposes a clean, structured Study Guide.
 */
export function normalizeTopicStudyGuide(topic) {
  const title = topic?.title || "Topic";
  const subs = Array.isArray(topic?.subtopics) && topic.subtopics.length ? topic.subtopics : [title];
  const rawGuide = topic?.studyGuide;
  const overview =
    (rawGuide && typeof rawGuide.overview === "string" && rawGuide.overview.trim()) ||
    topic?.lessonSummary ||
    topic?.description ||
    `${title} covers ${subs.join(", ")}.`;

  const keyConcepts =
    rawGuide && Array.isArray(rawGuide.keyConcepts) && rawGuide.keyConcepts.length > 0
      ? rawGuide.keyConcepts
          .filter((c) => c && (c.title || c.explanation))
          .map((c) => ({
            title: String(c.title || title),
            explanation: String(c.explanation || ""),
          }))
      : subs.slice(0, 4).map((sub, idx) => ({
          title: String(sub),
          explanation:
            (Array.isArray(topic?.keyPoints) && topic.keyPoints[idx]) ||
            `Core concept in ${title}: review definitions, rules, and worked examples for ${sub}.`,
        }));

  const coreTakeaways =
    rawGuide && Array.isArray(rawGuide.coreTakeaways) && rawGuide.coreTakeaways.length > 0
      ? rawGuide.coreTakeaways.map((x) => String(x)).filter(Boolean)
      : Array.isArray(topic?.keyPoints) && topic.keyPoints.length > 0
      ? topic.keyPoints.map((x) => String(x)).filter(Boolean)
      : [`Master ${subs.slice(0, 2).join(" and ")} in ${title} and verify with a concept check.`];

  const studyTips =
    (rawGuide && typeof rawGuide.studyTips === "string" && rawGuide.studyTips.trim()) ||
    topic?.analogy ||
    "";

  return {
    overview,
    keyConcepts,
    coreTakeaways,
    studyTips,
  };
}

/**
 * Dynamically calculates daily & overall syllabus progress from workload,
 * verified task completions, completed topics, and daily pacing budget.
 * @param {{ topics?: any[], dailyPlan?: any[], dailyMinutes?: number, examDate?: string }} [params]
 */
export function evaluateSyllabusProgressLocally({
  topics = [],
  dailyPlan = [],
  dailyMinutes = 60,
  examDate = "",
} = {}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const budget = Math.max(20, Number(dailyMinutes) || 60);
  const allTasks = Array.isArray(dailyPlan) ? dailyPlan.flatMap((d) => d.tasks || []) : [];

  const totalTopicMinutes = topics.reduce((sum, t) => sum + (Number(t.estimatedMinutes) || 45), 0);
  const doneTopicMinutes = topics
    .filter((t) => t.status === "Done")
    .reduce((sum, t) => sum + (Number(t.estimatedMinutes) || 45), 0);

  const totalTaskMinutes = allTasks.reduce((sum, t) => sum + (Number(t.minutes) || 30), 0);
  const doneTaskMinutes = allTasks
    .filter((t) => Boolean(t.done))
    .reduce((sum, t) => sum + (Number(t.minutes) || 30), 0);

  const overallPercent =
    totalTaskMinutes > 0
      ? Math.round((doneTaskMinutes / totalTaskMinutes) * 100)
      : totalTopicMinutes > 0
      ? Math.round((doneTopicMinutes / totalTopicMinutes) * 100)
      : 0;

  // Determine today's active session & verified progress today
  const verifiedTodayTasks = allTasks.filter(
    (t) => Boolean(t.done) && String(t.verifiedAt || "").slice(0, 10) === todayStr
  );
  const todayDayMatch = (dailyPlan || []).find((d) => d.date === todayStr);
  const firstIncompleteDay = (dailyPlan || []).find((d) => (d.tasks || []).some((t) => !t.done));
  const activeDay =
    todayDayMatch && (todayDayMatch.tasks || []).some((t) => !t.done)
      ? todayDayMatch
      : firstIncompleteDay || (dailyPlan || [])[dailyPlan.length - 1] || null;

  const activeDayTasks = activeDay?.tasks || [];
  const activeDayDoneTasks = activeDayTasks.filter((t) => Boolean(t.done));

  const tasksCompletedToday = Math.max(verifiedTodayTasks.length, activeDayDoneTasks.length);
  const tasksTargetToday = Math.max(
    tasksCompletedToday,
    activeDayTasks.length || Math.max(1, Math.round(budget / 30))
  );

  const verifiedTodayMinutes = verifiedTodayTasks.reduce((s, t) => s + (Number(t.minutes) || 30), 0);
  const activeDayDoneMinutes = activeDayDoneTasks.reduce((s, t) => s + (Number(t.minutes) || 30), 0);
  const dailyCompletedMinutes = Math.max(verifiedTodayMinutes, activeDayDoneMinutes);
  const dailyTargetMinutes = Math.max(
    dailyCompletedMinutes || 0,
    Number(activeDay?.totalMinutes) || budget
  );

  const dailyProgressPercent =
    tasksTargetToday > 0 && tasksCompletedToday >= tasksTargetToday
      ? 100
      : dailyTargetMinutes > 0
      ? Math.min(100, Math.round((dailyCompletedMinutes / dailyTargetMinutes) * 100))
      : 0;

  const weakTopics = topics.filter((t) => t.needsRevision || (t.weakScore || 0) > 0);
  const remainingMinutes = Math.max(0, (totalTaskMinutes || totalTopicMinutes) - (doneTaskMinutes || doneTopicMinutes));
  const daysRemainingEstimate = Math.max(0, Math.ceil(remainingMinutes / budget));

  let pacingStatus = "On Track";
  if (overallPercent === 100) {
    pacingStatus = "Ahead";
  } else if (weakTopics.length > 0 && dailyProgressPercent < 100) {
    pacingStatus = "Needs Focus";
  } else if (examDate) {
    const exam = new Date(examDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (!Number.isNaN(exam.getTime())) {
      const daysUntilExam = Math.max(1, Math.ceil((exam.getTime() - today.getTime()) / 86400000));
      if (daysRemainingEstimate > daysUntilExam) pacingStatus = "Behind";
      else if (dailyProgressPercent >= 100 && daysRemainingEstimate < daysUntilExam) pacingStatus = "Ahead";
    }
  } else if (dailyProgressPercent >= 100) {
    pacingStatus = "Ahead";
  }

  const nextTask = activeDayTasks.find((t) => !t.done) || allTasks.find((t) => !t.done);
  const nextFocusTopic =
    nextTask?.topicTitle ||
    weakTopics[0]?.title ||
    topics.find((t) => t.status !== "Done")?.title ||
    "All topics verified";

  const paceSummary =
    overallPercent === 100
      ? `All ${topics.length} syllabus topics and ${allTasks.length} study tasks have been AI-verified.`
      : `${tasksCompletedToday} of ${tasksTargetToday} tasks (${dailyCompletedMinutes}/${dailyTargetMinutes} min) verified for today's target. ${
          remainingMinutes > 0
            ? `~${daysRemainingEstimate} day${daysRemainingEstimate === 1 ? "" : "s"} of workload remaining at ${budget} min/day.`
            : ""
        }${weakTopics.length > 0 ? ` ${weakTopics.length} topic(s) flagged for review.` : ""}`.trim();

  return {
    overallPercent,
    dailyTargetMinutes,
    dailyCompletedMinutes,
    dailyProgressPercent,
    tasksCompletedToday,
    tasksTargetToday,
    pacingStatus,
    paceSummary,
    nextFocusTopic,
    evaluatedAt: new Date().toISOString(),
  };
}

/**
 * Generates a 3-question concept verification check grounded in a task's topic & Study Guide.
 * @param {{ task?: any, topic?: any, count?: number }} [params]
 */
export function buildTaskValidationAssessment({ task, topic, count = 3 } = {}) {
  const guide = normalizeTopicStudyGuide(topic || { title: task?.topicTitle || "Topic" });
  const topicTitle = topic?.title || task?.topicTitle || "this topic";
  const subject = topic?.subject || task?.subject || "Syllabus";
  const concepts = guide.keyConcepts;
  const takeaways = guide.coreTakeaways;
  const questions = [];

  for (let i = 0; i < count; i++) {
    if (i === 0 && concepts.length > 0) {
      const targetConcept = concepts[0];
      const correct = targetConcept.title;
      const options = [
        correct,
        `Unrelated topic outside ${subject}`,
        `Skipping ${topicTitle} fundamentals`,
        `Ignoring ${guide.keyConcepts[1]?.title || "core examples"}`,
      ];
      const correctIndex = 1;
      [options[0], options[correctIndex]] = [options[correctIndex], options[0]];
      questions.push({
        id: `val-q-0`,
        conceptTitle: targetConcept.title,
        question: `According to the "${topicTitle}" Study Guide, which core concept explains: "${targetConcept.explanation.slice(0, 110)}"?`,
        options,
        correctIndex,
        explanation: `${targetConcept.title}: ${targetConcept.explanation}`,
      });
    } else if (i === 1 && takeaways.length > 0) {
      const targetTakeaway = takeaways[0];
      const options = [
        targetTakeaway,
        `Memorize isolated terms without practicing ${topicTitle} examples`,
        `Skip prerequisite review and avoid checking edge cases`,
        `Treat ${subject} concepts as unrelated to ${topicTitle}`,
      ];
      const correctIndex = 2;
      [options[0], options[correctIndex]] = [options[correctIndex], options[0]];
      questions.push({
        id: `val-q-1`,
        conceptTitle: concepts[1]?.title || topicTitle,
        question: `Which statement accurately reflects a core takeaway from the "${topicTitle}" Study Guide?`,
        options,
        correctIndex,
        explanation: targetTakeaway,
      });
    } else {
      const conceptFocus = concepts[i % Math.max(1, concepts.length)]?.title || topicTitle;
      const options = [
        `Apply ${conceptFocus} step by step and verify boundary conditions`,
        `Skip worked examples for ${conceptFocus} completely`,
        `Avoid reviewing mistakes when practicing ${topicTitle}`,
        `Rely only on guesswork instead of ${topicTitle} principles`,
      ];
      const correctIndex = 0;
      questions.push({
        id: `val-q-${i}`,
        conceptTitle: conceptFocus,
        question: `To complete "${task?.taskTitle || topicTitle}", what demonstrates mastery of ${conceptFocus}?`,
        options,
        correctIndex,
        explanation: `Applying ${conceptFocus} step by step and testing boundary cases confirms readiness to move forward.`,
      });
    }
  }

  return questions;
}

/**
 * Evaluates a user's answers to a task validation assessment.
 * Passing threshold: >= 2 out of 3 (>= 67%).
 * @param {{ task?: any, topic?: any, questions?: any[], answers?: any[] }} [params]
 */
export function evaluateTaskValidationLocally({ task, topic, questions = [], answers = [] } = {}) {
  const total = questions.length;
  const passThreshold = Math.max(1, Math.ceil(total * 0.66));
  const results = questions.map((q, idx) => {
    const selectedIndex = answers[idx];
    const isCorrect = selectedIndex === q.correctIndex;
    return {
      id: q.id || `q-${idx}`,
      conceptTitle: q.conceptTitle || topic?.title || task?.topicTitle || "Concept",
      question: q.question,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation || "",
    };
  });

  const score = results.filter((r) => r.isCorrect).length;
  const passed = total > 0 && score >= passThreshold;
  const missedConcepts = Array.from(
    new Set(results.filter((r) => !r.isCorrect).map((r) => r.conceptTitle))
  );

  const feedbackSummary = passed
    ? `Passed AI validation (${score}/${total}). "${task?.taskTitle || topic?.title}" is now marked Completed and your daily syllabus progress has been updated.`
    : `Not passed yet (${score}/${total}; need at least ${passThreshold}/${total}). Review ${
        missedConcepts.length ? missedConcepts.join(", ") : "the Study Guide concepts"
      } and retry validation.`;

  return {
    passed,
    score,
    total,
    passThreshold,
    missedConcepts,
    feedbackSummary,
    results,
  };
}
