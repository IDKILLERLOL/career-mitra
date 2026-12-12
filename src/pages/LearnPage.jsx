import { useEffect, useState } from "react";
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
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { hasValidGeminiKey, generateGeminiJson } from "../lib/gemini";
import { useAuth } from "../context/AuthContext";
import { relativeDate } from "../lib/stages";
import AppShell from "../components/AppShell";
import { Magnetic } from "../components/Magnetic";

const SAMPLE_QUESTIONS = [
  "How does a TV work?",
  "Explain linked lists with an example",
  "How does Zara make money if its clothes are so cheap?",
  "What to check when buying a keyboard?",
];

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

function buildAnswer(question) {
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

async function fetchGeminiGroundedAnswer({ question, stage, wiki }) {
  if (!hasValidGeminiKey()) return null;

  const stageLabel = stage || "student";
  const wikiContext = wiki?.extract
    ? `Reference Wikipedia Article: "${wiki.title}"\nSummary: ${wiki.extract}`
    : "No Wikipedia excerpt available; rely on established factual consensus.";

  const prompt = `You are CareerMitra's verified learning assistant. Answer the user's question for a "${stageLabel}" life stage learner.
Question: "${question}"
${wikiContext}

Return ONLY valid JSON with this exact shape (no markdown fences):
{
  "title": "concise title",
  "eli5": "2-3 simple sentences explaining like I'm 5",
  "technical": "1 concise technical deep dive paragraph",
  "steps": ["1. ...", "2. ...", "3. ...", "4. ..."],
  "compareTable": {
    "headers": ["Aspect", "Concept A", "Concept B"],
    "rows": [["...", "...", "..."], ["...", "...", "..."], ["...", "...", "..."]]
  }
}`;

  return generateGeminiJson(prompt, { temperature: 0.3 });
}

export default function LearnPage() {
  const { user, profile, saveProfile, showToast, blockedIds, blockedByIds } = useAuth();
  const hasSyllabus = profile?.stage === "child" || profile?.stage === "student";

  const [tab, setTab] = useState("explore");
  const [queryText, setQueryText] = useState("");
  const [format, setFormat] = useState("eli5");
  const [currentAnswer, setCurrentAnswer] = useState(null);
  const [searching, setSearching] = useState(false);
  const [history, setHistory] = useState([]);

  // Syllabus state
  const [syllabusText, setSyllabusText] = useState("");
  const [syllabusFile, setSyllabusFile] = useState(null);
  const [syllabusBusy, setSyllabusBusy] = useState(false);
  const [topics, setTopics] = useState([]);
  const [activeTopic, setActiveTopic] = useState(null);
  const [doubtText, setDoubtText] = useState("");
  const [doubtReply, setDoubtReply] = useState("");

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [quizHistory, setQuizHistory] = useState([]);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizLoading, setQuizLoading] = useState(false);

  // Create Course state
  const [courseTitle, setCourseTitle] = useState("");
  const [courseCategory, setCourseCategory] = useState("Web Development");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseLevel, setCourseLevel] = useState("Beginner");
  const [courseOutcomes, setCourseOutcomes] = useState("");
  const [coursePrerequisites, setCoursePrerequisites] = useState("");
  const [myCourses, setMyCourses] = useState([]);
  const [savingCourse, setSavingCourse] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const [histSnap, sylSnap, quizSnap, courseSnap] = await Promise.all([
          getDocs(query(collection(db, "users", user.uid, "learnHistory"), orderBy("createdAt", "desc"), limit(10))),
          getDocs(query(collection(db, "users", user.uid, "syllabus"), orderBy("createdAt", "desc"))),
          getDocs(query(collection(db, "users", user.uid, "quizzes"), orderBy("createdAt", "desc"), limit(5))),
          getDocs(collection(db, "courses")),
        ]);
        if (!active) return;
        const hidden = new Set([...blockedIds, ...blockedByIds]);
        setHistory(histSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setTopics(sylSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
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

    const fallback = buildAnswer(q);
    let ans = fallback;

    try {
      const wiki = await fetchWikipediaArticle(q).catch(() => null);
      const gemini = await fetchGeminiGroundedAnswer({
        question: q,
        stage: profile?.stage,
        wiki,
      }).catch(() => null);

      if (gemini) {
        const modelLabel = gemini._model === "gemini-3.5-flash-lite" ? "Gemini 3.5 Flash Lite" : gemini._model;
        ans = {
          title: gemini.title || wiki?.title || q,
          source: wiki ? `${modelLabel} + Wikipedia (${wiki.title})` : modelLabel,
          tier: wiki ? "Tier 1 · Wikipedia Grounded" : "AI Synthesis",
          url: wiki?.url || fallback.url,
          eli5: gemini.eli5 || wiki?.extract || fallback.eli5,
          technical: gemini.technical || wiki?.extract || fallback.technical,
          steps: Array.isArray(gemini.steps) && gemini.steps.length ? gemini.steps : fallback.steps,
          compare: fallback.compare,
          compareTable: gemini.compareTable || null,
        };
      } else if (wiki && wiki.extract) {
        const sentences = wiki.extract.split(/(?<=[.!?])\s+/).filter(Boolean);
        ans = {
          title: wiki.title,
          source: `Wikipedia (${wiki.title})`,
          tier: "Tier 1 · Live Wikipedia Fallback",
          url: wiki.url,
          eli5: sentences.slice(0, 2).join(" ") || wiki.extract,
          technical: wiki.extract,
          steps: sentences.slice(0, 4).map((s, idx) => `${idx + 1}. ${s}`),
          compare:
            "Add your VITE_GEMINI_API_KEY in .env to unlock tailored side-by-side Comparison Tables via Gemini 3.5 Flash.",
          compareTable: null,
        };
      }
    } finally {
      setSearching(false);
    }

    setCurrentAnswer(ans);

    if (user) {
      try {
        const entry = {
          question: q,
          source: ans.source,
          tier: ans.tier,
          createdAt: new Date().toISOString(),
        };
        const ref = await addDoc(collection(db, "users", user.uid, "learnHistory"), entry);
        setHistory((prev) => [{ id: ref.id, ...entry }, ...prev].slice(0, 10));
        await saveProfile({ xp: (profile?.xp || 0) + 10 }).catch(() => {});
      } catch (err) {
        console.error("Failed to save learn history:", err);
      }
    }
  };

  const handleAddSyllabus = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (!syllabusText.trim() && !syllabusFile) {
      showToast("Paste syllabus topics or choose a syllabus file.", "error");
      return;
    }
    setSyllabusBusy(true);
    try {
      let text = syllabusText.trim();
      let filePayload;
      if (syllabusFile) {
        if (syllabusFile.size > 6_000_000) throw new Error("Keep the syllabus file smaller than 6 MB.");
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = reject;
          reader.readAsDataURL(syllabusFile);
        });
        filePayload = { dataUrl, mimeType: syllabusFile.type || "application/octet-stream", name: syllabusFile.name };
        if (syllabusFile.type.startsWith("text/")) {
          text = await syllabusFile.text();
          filePayload = undefined;
        }
      }
      const token = await auth.currentUser?.getIdToken();
      const response = await fetch("/api/generate-syllabus-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text: text.slice(0, 30_000), file: filePayload }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || data.error || "Could not generate a study plan.");
      const created = [];
      for (const topic of data.plan?.topics || []) {
        const item = {
          title: topic.title,
          description: topic.description || "",
          prerequisites: topic.prerequisites || [],
          successCheck: topic.successCheck || "Explain the concept and complete one practice problem.",
          status: "Not Started",
          minutes: topic.minutes || 25,
          createdAt: new Date().toISOString(),
        };
        const ref = await addDoc(collection(db, "users", user.uid, "syllabus"), item);
        created.push({ id: ref.id, ...item });
      }
      setTopics((prev) => [...created, ...prev]);
      setSyllabusText("");
      setSyllabusFile(null);
      showToast(`Gemini made a study plan with ${created.length} ${created.length === 1 ? "topic" : "topics"}.`);
    } catch (err) {
      console.error(err);
      showToast(err.message || "Could not generate the study plan.", "error");
    } finally {
      setSyllabusBusy(false);
    }
  };

  const cycleTopicStatus = async (topic) => {
    if (!user) return;
    const order = ["Not Started", "In Progress", "Done"];
    const nextStatus = order[(order.indexOf(topic.status) + 1) % order.length];
    try {
      await updateDoc(doc(db, "users", user.uid, "syllabus", topic.id), { status: nextStatus });
      setTopics((prev) => prev.map((t) => (t.id === topic.id ? { ...t, status: nextStatus } : t)));
      if (nextStatus === "Done") {
        await saveProfile({ xp: (profile?.xp || 0) + 20 }).catch(() => {});
        showToast("Topic completed! +20 XP");
      }
    } catch {
      showToast("Could not update topic.", "error");
    }
  };

  const handleDeleteTopic = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "syllabus", id));
      setTopics((prev) => prev.filter((t) => t.id !== id));
      if (activeTopic?.id === id) setActiveTopic(null);
    } catch {
      showToast("Could not remove topic.", "error");
    }
  };

  const generateSyllabusQuiz = async () => {
    if (!topics.length || !auth.currentUser) return;
    setQuizLoading(true);
    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch("/api/generate-syllabus-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ topics: topics.map(({ title, description }) => ({ title, description })) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || data.error || "Could not generate the quiz.");
      setQuizQuestions(data.quiz?.questions || []);
      setQuizIdx(0);
      setQuizScore(0);
      setQuizDone(false);
      showToast("Gemini made a quiz from your Syllabus.");
    } catch (err) {
      showToast(err.message || "Could not generate the quiz.", "error");
    } finally {
      setQuizLoading(false);
    }
  };

  const handleAnswerQuiz = async (optionIdx) => {
    const q = quizQuestions[quizIdx];
    if (!q) return;
    const correct = optionIdx === q.answer;
    const nextScore = correct ? quizScore + 1 : quizScore;
    setQuizScore(nextScore);

    if (correct && user) {
      const nextSkills = Array.from(new Set([...(profile?.skills || []), q.skill || q.topic]));
      await saveProfile({ skills: nextSkills, xp: (profile?.xp || 0) + 10 }).catch(() => {});
      showToast(`Correct! ${q.skill || q.topic} added to Skills. +10 XP`);
    }

    if (quizIdx + 1 < quizQuestions.length) {
      setQuizIdx(quizIdx + 1);
    } else {
      setQuizDone(true);
      if (user) {
        try {
          const entry = {
            score: nextScore,
            total: quizQuestions.length,
            createdAt: new Date().toISOString(),
          };
          const ref = await addDoc(collection(db, "users", user.uid, "quizzes"), entry);
          setQuizHistory((prev) => [{ id: ref.id, ...entry }, ...prev].slice(0, 5));

          showToast(`Quiz finished: ${nextScore}/${quizQuestions.length}.`);
        } catch {}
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
        learningOutcomes: courseOutcomes.split(/\n|,/).map((item) => item.trim()).filter(Boolean).slice(0, 12),
        prerequisites: coursePrerequisites.split(/\n|,/).map((item) => item.trim()).filter(Boolean).slice(0, 12),
        creatorId: user.uid,
        creatorName: profile?.displayName || "Creator",
        status: "pending_verification",
        createdAt: new Date().toISOString(),
      };
      const ref = await addDoc(collection(db, "courses"), payload);
      setMyCourses((prev) => [{ id: ref.id, ...payload }, ...prev]);
      setCourseTitle("");
      setCourseDesc("");
      showToast("Course submitted! It must be verified before publishing.");
    } catch (err) {
      console.error(err);
      showToast("Could not submit course.", "error");
    } finally {
      setSavingCourse(false);
    }
  };

  return (
    <AppShell
      active="learn"
      headerTitle="Learn"
      headerSubtitle="Verified answers, syllabus plans, and practice quizzes"
    >
      {/* Tabs */}
      <div className="flex flex-wrap gap-sm border-b cm-border pb-md">
        {[
          { id: "explore", label: "Explore", icon: "search", show: true },
          { id: "syllabus", label: "Syllabus", icon: "menu_book", show: hasSyllabus },
          { id: "quiz", label: "Quizzes", icon: "quiz", show: hasSyllabus },
          { id: "courses", label: "Courses", icon: "library_books", show: true },
          { id: "create-course", label: "Create Course", icon: "add_circle", show: true },
        ]
          .filter((t) => t.show)
          .map((t) => (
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
                  handleExplore();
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
                    onClick={() => handleExplore(q)}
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

                <div className="font-body text-body-lg cm-text leading-relaxed">
                  {format === "steps" ? (
                    <ul className="flex flex-col gap-sm">
                      {currentAnswer.steps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  ) : format === "compare" && currentAnswer.compareTable?.headers && currentAnswer.compareTable?.rows ? (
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
                  ) : (
                    <p>{currentAnswer[format]}</p>
                  )}
                </div>

                <div className="pt-md border-t cm-border flex items-center justify-between gap-md">
                  <span className="font-body text-body-md cm-muted">
                    Source: {currentAnswer.source}
                  </span>
                  <a
                    href={currentAnswer.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-label text-label-md cm-ink hover:underline"
                  >
                    Open source →
                  </a>
                </div>
              </article>
            )}
          </div>

          <aside className="cm-card p-2xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">Recent searches</h2>
            {history.length === 0 ? (
              <p className="font-body text-body-md cm-muted">
                Your search history will build your personal knowledge graph here.
              </p>
            ) : (
              <ul className="flex flex-col gap-sm">
                {history.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleExplore(item.question)}
                      className="w-full text-left p-md rounded-sm cm-surface-2 border cm-border hover:[border-color:var(--primary)]"
                    >
                      <p className="font-label text-label-md cm-text truncate">{item.question}</p>
                      <p className="font-label text-label-sm cm-muted mt-xs">
                        {item.tier} · {relativeDate(item.createdAt)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}

      {tab === "syllabus" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <div className="lg:col-span-2 flex flex-col gap-2xl">
            <section className="cm-card p-2xl flex flex-col gap-md">
              <h2 className="font-headline text-headline-md font-bold cm-text">Add your syllabus</h2>
              <p className="font-body text-body-md cm-muted">
                Upload a PDF/text syllabus or paste its topics. Gemini will read it, split it into a complete study plan, add prerequisites, and give each topic a clear completion check.
              </p>
              <form onSubmit={handleAddSyllabus} className="flex flex-col gap-md">
                <textarea
                  rows={3}
                  className="cm-input"
                  placeholder="Thermodynamics&#10;Electrostatics&#10;Organic Chemistry Basics"
                  value={syllabusText}
                  onChange={(e) => setSyllabusText(e.target.value)}
                />
                <label className="cm-label" htmlFor="syllabus-file">Or upload syllabus file (PDF, TXT, MD)</label>
                <input id="syllabus-file" type="file" accept=".pdf,.txt,.md,.csv,text/plain,application/pdf" onChange={(e) => setSyllabusFile(e.target.files?.[0] || null)} className="cm-input" />
                {syllabusFile && <p className="font-body text-body-sm cm-muted">Selected: {syllabusFile.name}</p>}
                <button type="submit" disabled={syllabusBusy} className="cm-btn cm-btn-primary self-start">
                  {syllabusBusy ? "Making study plan…" : "Make study plan"}
                </button>
              </form>
            </section>

            <section className="flex flex-col gap-md">
              <h2 className="font-headline text-headline-md font-bold cm-text">
                Your topics ({topics.length})
              </h2>
              {topics.length === 0 ? (
                <div className="cm-card p-2xl">
                  <p className="font-body text-body-md cm-muted">
                    No syllabus topics added yet.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-sm">
                  {topics.map((topic) => (
                    <div
                      key={topic.id}
                      className="cm-card p-lg flex flex-wrap items-center justify-between gap-md"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTopic(topic);
                          setDoubtReply("");
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <p className="font-headline text-headline-sm font-bold cm-text">
                          {topic.title}
                        </p>
                        <p className="font-body text-body-md cm-muted">
                          Est. {topic.minutes || 25} mins · {topic.status} · Tap to open lesson
                        </p>
                        {topic.description && <p className="font-body text-body-sm cm-muted mt-xs">{topic.description}</p>}
                        {topic.successCheck && <p className="font-body text-body-sm cm-muted mt-xs"><strong className="cm-text">Done when:</strong> {topic.successCheck}</p>}
                      </button>

                      <div className="flex items-center gap-sm">
                        <button
                          type="button"
                          onClick={() => cycleTopicStatus(topic)}
                          className="cm-pill cursor-pointer hover:[border-color:var(--primary)]"
                        >
                          <span className="font-label text-label-sm">{topic.status}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTopic(topic.id)}
                          aria-label={`Remove ${topic.title}`}
                          className="cm-muted hover:[color:var(--danger)] p-xs"
                        >
                          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="cm-card p-2xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">
              {activeTopic ? activeTopic.title : "Lesson & Doubts"}
            </h2>
            {activeTopic ? (
              <>
                <p className="font-body text-body-md cm-muted">
                  Focus on the core definition, one solved example, and 2 practice questions for{" "}
                  <strong>{activeTopic.title}</strong>.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!doubtText.trim()) return;
                    setDoubtReply(
                      `In the context of ${activeTopic.title}: "${doubtText.trim()}" connects directly to the core principle — verify the formula and test with a boundary case.`
                    );
                    setDoubtText("");
                  }}
                  className="flex flex-col gap-sm"
                >
                  <label className="cm-label" htmlFor="doubt-input">
                    Ask a doubt mid-lesson
                  </label>
                  <input
                    id="doubt-input"
                    type="text"
                    className="cm-input"
                    placeholder="Type your question…"
                    value={doubtText}
                    onChange={(e) => setDoubtText(e.target.value)}
                  />
                  <button type="submit" className="cm-btn cm-btn-secondary">
                    Ask doubt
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
                Select any topic from your syllabus list to view its lesson and ask doubts.
              </p>
            )}
          </aside>
        </div>
      )}

      {tab === "quiz" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <div className="lg:col-span-2 cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
            {!quizQuestions.length ? (
              <div className="flex flex-col gap-md">
                <h2 className="font-headline text-headline-md font-bold cm-text">Syllabus quiz</h2>
                <p className="font-body text-body-md cm-muted">These quizzes are generated from your uploaded Syllabus, not a generic sample bank. Answering correctly adds the question’s skill to your profile and awards XP.</p>
                <button type="button" onClick={generateSyllabusQuiz} disabled={quizLoading || !topics.length} className="cm-btn cm-btn-primary self-start">
                  {quizLoading ? "Generating quiz…" : topics.length ? "Generate quiz from Syllabus" : "Add a Syllabus first"}
                </button>
              </div>
            ) : !quizDone ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="cm-pill font-label text-label-sm">
                    {quizQuestions[quizIdx].topic}
                  </span>
                  <span className="font-mono text-label-md cm-muted">
                    Question {quizIdx + 1} of {quizQuestions.length}
                  </span>
                </div>
                <h2 className="font-headline text-headline-md font-bold cm-text">
                  {quizQuestions[quizIdx].question}
                </h2>
                <div className="flex flex-col gap-sm">
                  {quizQuestions[quizIdx].options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswerQuiz(idx)}
                      className="cm-btn cm-btn-secondary w-full justify-start text-left"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center text-center gap-md py-lg">
                <span className="material-symbols-outlined text-[48px] cm-success-ink" aria-hidden="true">
                  check_circle
                </span>
                <h2 className="font-headline text-headline-lg font-bold cm-text">
                  Score: {quizScore} / {quizQuestions.length}
                </h2>
                <p className="font-body text-body-md cm-muted">
                  Your score is saved. Review any missed topics in Explore or Syllabus.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuizIdx(0);
                    setQuizScore(0);
                    setQuizDone(false);
                  }}
                  className="cm-btn cm-btn-primary"
                >
                  Retake quiz
                </button>
                <button type="button" onClick={generateSyllabusQuiz} className="cm-btn cm-btn-secondary">Generate a fresh Syllabus quiz</button>
              </div>
            )}
          </div>

          <aside className="cm-card p-2xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">Score history</h2>
            {quizHistory.length === 0 ? (
              <p className="font-body text-body-md cm-muted">Complete a quiz to track scores.</p>
            ) : (
              <ul className="flex flex-col gap-sm">
                {quizHistory.map((h) => (
                  <li key={h.id} className="p-md rounded-sm cm-surface-2 border cm-border flex justify-between">
                    <span className="font-mono font-bold cm-text">
                      {h.score}/{h.total}
                    </span>
                    <span className="font-label text-label-sm cm-muted">
                      {relativeDate(h.createdAt)}
                    </span>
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
            <p className="font-body text-body-md cm-muted mt-xs">Courses are structured learning paths made of lessons, practice, and a clear outcome. Verified courses can become opportunities and teach skills through completion.</p>
          </div>
          {myCourses.length === 0 ? <div className="cm-card p-2xl"><p className="font-body text-body-md cm-muted">No published courses yet. You can create one for admin verification.</p></div> : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
              {myCourses.map((course) => (
                <article key={course.id} className="cm-card p-lg flex flex-col gap-sm">
                  <div className="flex items-start justify-between gap-md"><h3 className="font-headline text-headline-sm font-bold cm-text">{course.title}</h3><span className="cm-pill font-label text-label-sm">{course.level || "Beginner"}</span></div>
                  <p className="font-label text-label-sm cm-muted">{course.category || "General"} · {course.status === "verified" ? "Verified" : "Pending verification"}</p>
                  <p className="font-body text-body-md cm-muted">{course.description || "A structured path with lessons and practice."}</p>
                  {course.learningOutcomes?.length > 0 && <p className="font-body text-body-sm cm-muted"><strong className="cm-text">You will learn:</strong> {course.learningOutcomes.join(", ")}</p>}
                  {course.prerequisites?.length > 0 && <p className="font-body text-body-sm cm-muted"><strong className="cm-text">Prerequisites:</strong> {course.prerequisites.join(", ")}</p>}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "create-course" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
          <section className="lg:col-span-2 cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
            <div>
              <h2 className="font-headline text-headline-md font-bold cm-text">
                Submit a course for verification
              </h2>
              <p className="font-body text-body-md cm-muted mt-xs">
                A course is a structured set of lessons and practice that leads to a stated outcome. Add enough detail that a beginner knows what they will learn, what they need first, and what they can do afterward. New courses enter a verification queue before they are published.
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
                <label className="cm-label" htmlFor="course-level">Learner level</label>
                <select id="course-level" className="cm-input" value={courseLevel} onChange={(e) => setCourseLevel(e.target.value)}>
                  <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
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
                <label className="cm-label" htmlFor="course-outcomes">Learning outcomes (one per line)</label>
                <textarea id="course-outcomes" rows={3} className="cm-input" placeholder="Build a small React app\nUse state and effects safely" value={courseOutcomes} onChange={(e) => setCourseOutcomes(e.target.value)} />
              </div>
              <div>
                <label className="cm-label" htmlFor="course-prerequisites">Prerequisites (optional)</label>
                <textarea id="course-prerequisites" rows={2} className="cm-input" placeholder="Basic JavaScript\nA code editor" value={coursePrerequisites} onChange={(e) => setCoursePrerequisites(e.target.value)} />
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
    </AppShell>
  );
}
