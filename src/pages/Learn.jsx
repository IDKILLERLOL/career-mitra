import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useApp } from "../context/AppContext";

const FORMATS = ["ELI5", "Technical Deep Dive", "Step-by-Step", "Comparison Table"];

function buildDynamicAnswer(query) {
  return {
    title: query,
    headline: `Structured overview: ${query}`,
    credibilityBadge: "Tier 1: Verified Reference Engine",
    formats: {
      ELI5: [
        `${query} can be understood by breaking the core mechanism into inputs, transformation, and real-world output.`,
        `Connect an external knowledge API or dataset in src/data/schemas.js to stream live citations for "${query}".`,
      ],
      "Technical Deep Dive": [
        `Technical breakdown for ${query}: formal principles, boundary conditions, and standard metrics used in practice.`,
        `Verify edge cases against primary documentation and test assumptions with concrete examples.`,
      ],
      "Step-by-Step": [
        `1. Identify the core concept behind "${query}".`,
        `2. Trace one concrete example from start to finish.`,
        `3. Test your understanding with a 4-question check or create a Learning Goal.`,
      ],
      "Comparison Table": {
        headers: ["Dimension", "Core Fundamentals", "Surface Memorization"],
        rows: [
          ["Retention", "Long-term across stages", "Fades within days"],
          ["Transferability", "Solves unseen problems", "Breaks on variations"],
          ["Verification", "Backed by primary sources", "Unverified shortcuts"],
        ],
      },
    },
    quickCheck: "Turn this concept into a Learning Goal to auto-create a structured study module.",
  };
}

function buildTopicQuiz(topic) {
  const title = topic ? topic.title : "Selected Topic";
  const subject = topic ? topic.subject : "General";
  return [
    {
      q: `What is the primary focus when studying "${title}" (${subject})?`,
      opts: [
        "Understanding core definitions and governing rules",
        "Memorizing without examples",
        "Skipping practice problems",
        "Ignoring boundary conditions",
      ],
      ans: 0,
      exp: `Mastering core definitions and governing rules is the foundation of ${title}.`,
    },
    {
      q: `What happens in CareerMitra when you mark "${title}" as Done?`,
      opts: [
        "Nothing changes",
        "Awards +50 XP and updates linked Goal progress",
        "Deletes your notes",
        "Resets your streak",
      ],
      ans: 1,
      exp: "Completing a syllabus topic awards +50 XP and advances any linked Learning Goal.",
    },
    {
      q: `How does CareerMitra handle scores below 60% on "${title}"?`,
      opts: [
        "Hides the topic",
        "Flags it as a Weak Topic for spaced repetition",
        "Deletes quiz history",
        "Disables Goals",
      ],
      ans: 1,
      exp: "Scores under 60% flag the topic as a Weak Topic and schedule spaced-repetition review.",
    },
    {
      q: `Which approach best tests mastery of "${title}"?`,
      opts: [
        "Passive re-reading only",
        "Active recall + worked examples",
        "Skipping self-checks",
        "Studying once without review",
      ],
      ans: 1,
      exp: "Active recall paired with worked examples builds durable retention.",
    },
  ];
}

export default function Learn() {
  const {
    state,
    stageMeta,
    addGoal,
    addSyllabusTopicsBulk,
    updateTopicStatus,
    addTopicDoubt,
    recordQuizResult,
    addSearchHistory,
    toggleSaveItem,
  } = useApp();

  const [searchParams] = useSearchParams();
  const syllabusAllowed = stageMeta.features.syllabusQuiz;

  const initialMode = searchParams.get("mode");
  const initialGoalId = searchParams.get("goalId");

  const [activeMode, setActiveMode] = useState(() =>
    ["explore", "syllabus", "quiz"].includes(initialMode) ? initialMode : "explore"
  );
  const [queryInput, setQueryInput] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [activeFormat, setActiveFormat] = useState("ELI5");
  const [syllabusText, setSyllabusText] = useState("");
  const [selectedTopicId, setSelectedTopicId] = useState(() => {
    if (initialGoalId) {
      const m = state.syllabusTopics.find((t) => t.linkedGoalId === initialGoalId);
      if (m) return m.id;
    }
    return null;
  });
  const [doubtInput, setDoubtInput] = useState("");
  const [activeQuizTopicId, setActiveQuizTopicId] = useState(null);
  const [quizSelections, setQuizSelections] = useState({});
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!syllabusAllowed && activeMode !== "explore") {
      setActiveMode("explore");
    }
  }, [syllabusAllowed, activeMode]);

  const showToast = (msg) => {
    setToast(msg);
  };

  const stageTopics = state.syllabusTopics.filter((t) => t.stage === state.lifeStage);
  const activeTopic = stageTopics.find((t) => t.id === selectedTopicId) || stageTopics[0] || null;
  const quizTopic = stageTopics.find((t) => t.id === activeQuizTopicId) || stageTopics[0] || null;
  const quizQuestions = quizTopic ? buildTopicQuiz(quizTopic) : [];
  const stageQuizHistory = state.quizScores.filter((q) => q.stage === state.lifeStage);
  const weakList = state.weakTopics
    .map((id) => state.syllabusTopics.find((t) => t.id === id))
    .filter(Boolean);

  const answerData = activeQuery ? buildDynamicAnswer(activeQuery) : null;
  const isSaved = answerData ? state.savedItems.includes(`explore:${answerData.title}`) : false;

  const handleExploreSubmit = (e) => {
    e.preventDefault();
    const clean = queryInput.trim();
    if (!clean) return;
    setActiveQuery(clean);
    addSearchHistory(clean, activeFormat);
  };

  const handlePasteSyllabus = (e) => {
    e.preventDefault();
    const lines = syllabusText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return;
    const parsed = lines.map((line, i) => {
      const [title, hrsPart] = line.split("|").map((x) => x.trim());
      const hrs = hrsPart ? parseFloat(hrsPart) || 1.5 : 1.5;
      return {
        title,
        subject: `${state.lifeStage} Syllabus`,
        estimatedMinutes: Math.round(hrs * 60),
        spacedRepetitionDue: i === 0,
      };
    });
    const added = addSyllabusTopicsBulk(parsed);
    if (added.length) {
      setSelectedTopicId(added[0].id);
      setSyllabusText("");
      showToast(`Generated ${added.length} syllabus topics!`);
    }
  };

  const handleDoubtSubmit = (e) => {
    e.preventDefault();
    if (!activeTopic || !doubtInput.trim()) return;
    addTopicDoubt(
      activeTopic.id,
      doubtInput,
      `In "${activeTopic.title}", verify the governing definition first, check boundary cases, and test on 1 solved example (+5 XP).`
    );
    setDoubtInput("");
    showToast("Doubt answered in context (+5 XP).");
  };

  const handleQuizSubmit = (e) => {
    e.preventDefault();
    if (!quizTopic) return;
    let score = 0;
    quizQuestions.forEach((item, idx) => {
      if (quizSelections[idx] === item.ans) score++;
    });
    const res = recordQuizResult(quizTopic.id, score, quizQuestions.length);
    showToast(`Scored ${score}/${quizQuestions.length} (${res.pct}%) · Earned +${res.xpEarned} XP!`);
  };

  return (
    <>
      <header className="bg-light-surface border-b border-light-border px-3xl py-lg flex flex-wrap items-center justify-between gap-lg">
        <div>
          <p className="font-label text-label-sm text-light-text-muted">
            Learn / {activeMode === "explore" ? "Explore" : activeMode === "syllabus" ? "Syllabus" : "Quiz & Tests"} ·{" "}
            {state.lifeStage}
          </p>
          <h1 className="font-headline text-headline-md text-light-text">
            {activeMode === "explore"
              ? activeQuery || `Explore (${state.lifeStage})`
              : activeMode === "syllabus"
              ? `${state.lifeStage} Syllabus Tree`
              : quizTopic
              ? `Quiz: ${quizTopic.title}`
              : "Quiz & Tests"}
          </h1>
        </div>

        <div className="flex items-center gap-sm" role="tablist" aria-label="Learn modes">
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === "explore"}
            onClick={() => setActiveMode("explore")}
            className={`min-h-5xl px-lg rounded-sm font-label text-label-md ${
              activeMode === "explore"
                ? "bg-light-primary text-light-on-primary"
                : "bg-light-surface border border-light-border text-light-text hover:border-light-primary"
            }`}
          >
            Explore
          </button>
          {syllabusAllowed && (
            <>
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === "syllabus"}
                onClick={() => setActiveMode("syllabus")}
                className={`min-h-5xl px-lg rounded-sm font-label text-label-md ${
                  activeMode === "syllabus"
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface border border-light-border text-light-text hover:border-light-primary"
                }`}
              >
                Syllabus
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === "quiz"}
                onClick={() => setActiveMode("quiz")}
                className={`min-h-5xl px-lg rounded-sm font-label text-label-md ${
                  activeMode === "quiz"
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface border border-light-border text-light-text hover:border-light-primary"
                }`}
              >
                Quiz &amp; Tests
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-sm">
          <button
            type="button"
            onClick={() => {
              if (!activeQuery) return;
              toggleSaveItem(`explore:${activeQuery}`);
              showToast("Updated saved Learn items.");
            }}
            className="min-h-5xl px-lg rounded-sm border border-light-border bg-light-surface hover:bg-light-surface-2 inline-flex items-center gap-sm"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              bookmark
            </span>
            <span className="font-label text-label-md">{isSaved ? "Saved" : "Save"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!activeQuery) {
                showToast("Search a topic first to turn it into a Learning goal.");
                return;
              }
              const g = addGoal({ title: `Master: ${activeQuery}`, category: "Learning" });
              if (g) showToast(`Created Learning goal "${g.title}" + synced study topic in Syllabus (+15 XP)!`);
            }}
            className="min-h-5xl px-lg rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover inline-flex items-center gap-sm"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              flag
            </span>
            <span className="font-label text-label-md">Make a goal</span>
          </button>
        </div>
      </header>

      {toast && (
        <div className="mx-3xl mt-lg px-lg py-md rounded-md bg-light-primary-soft border border-light-primary text-light-on-primary-soft font-label text-label-md flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast("")} className="font-label text-label-sm underline">
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-3xl py-2xl grid grid-cols-1 lg:grid-cols-3 gap-3xl items-start">
        {/* Left 2 Cols */}
        <div className="lg:col-span-2 flex flex-col gap-2xl">
          {activeMode === "explore" && (
            <>
              <form
                onSubmit={handleExploreSubmit}
                className="bg-light-surface border border-light-border rounded-md p-lg flex gap-sm shadow-sm"
              >
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="Ask any question to explore..."
                  className="flex-1 min-h-5xl px-lg rounded-sm border border-light-border bg-light-bg text-body-md text-light-text focus:border-light-primary focus:ring-0"
                />
                <button
                  type="submit"
                  className="min-h-5xl px-xl rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
                >
                  Ask
                </button>
              </form>

              <div
                role="tablist"
                aria-label="Answer format"
                className="grid grid-cols-2 sm:grid-cols-4 p-xs rounded-full bg-light-surface-2 border border-light-border"
              >
                {FORMATS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    role="tab"
                    aria-selected={fmt === activeFormat}
                    onClick={() => setActiveFormat(fmt)}
                    className={`min-h-5xl px-sm rounded-full font-label text-label-sm ${
                      fmt === activeFormat
                        ? "bg-light-surface text-light-text border border-light-border shadow-sm"
                        : "text-light-text-muted hover:text-light-text"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>

              {answerData ? (
                <div className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg">
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    <h2 className="font-headline text-headline-md text-light-text">{answerData.headline}</h2>
                    <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-success text-on-success font-label text-label-sm">
                      <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                        verified
                      </span>
                      <span>{answerData.credibilityBadge}</span>
                    </span>
                  </div>

                  {activeFormat === "Comparison Table" ? (
                    <div className="overflow-x-auto border border-light-border rounded-md">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-light-surface-2 border-b border-light-border">
                          <tr>
                            {answerData.formats["Comparison Table"].headers.map((h) => (
                              <th key={h} className="px-lg py-md font-label text-label-md text-light-text">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {answerData.formats["Comparison Table"].rows.map((row, idx) => (
                            <tr key={idx} className="border-b border-light-border last:border-b-0">
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-lg py-md font-body text-body-md ${
                                    cIdx === 0 ? "font-semibold text-light-text" : "text-light-text-muted"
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
                    (answerData.formats[activeFormat] || answerData.formats.ELI5).map((p, idx) => (
                      <p key={idx} className="font-body text-body-lg text-light-text">
                        {p}
                        <span className="inline-flex items-center px-sm rounded-full bg-light-primary-soft text-light-on-primary-soft font-label text-label-sm ml-xs">
                          {idx + 1}
                        </span>
                      </p>
                    ))
                  )}

                  <div className="bg-light-surface-2 border border-light-border rounded-md p-lg flex items-center gap-md">
                    <span className="material-symbols-outlined text-headline-md text-light-primary" aria-hidden="true">
                      lightbulb
                    </span>
                    <p className="font-body text-body-md text-light-text">
                      <strong>Quick check:</strong> {answerData.quickCheck}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-light-surface border border-light-border rounded-md p-3xl text-center flex flex-col items-center gap-md">
                  <span className="material-symbols-outlined text-headline-lg text-light-text-muted" aria-hidden="true">
                    search
                  </span>
                  <h2 className="font-headline text-headline-md text-light-text">No concept searched yet</h2>
                  <p className="font-body text-body-md text-light-text-muted">
                    Enter any question above to generate a structured answer and grow your Personal Knowledge Graph.
                  </p>
                </div>
              )}

              {/* Personal Knowledge Graph */}
              <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-md shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-headline-md text-light-text">
                    Personal Knowledge Graph / Recent Concepts
                  </h2>
                  <span className="font-label text-label-sm text-light-text-muted tabular-nums">
                    {state.searchHistory.length} concepts mapped
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-sm p-lg rounded-md bg-light-bg border border-light-border">
                  <span className="px-md py-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-sm">
                    {stageMeta.personaName} ({state.lifeStage})
                  </span>
                  {state.searchHistory.length > 0 ? (
                    <>
                      <span className="text-light-text-muted" aria-hidden="true">
                        →
                      </span>
                      {state.searchHistory.slice(0, 8).map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            setQueryInput(h.query);
                            setActiveQuery(h.query);
                          }}
                          className={`px-md py-xs rounded-full border font-label text-label-sm inline-flex items-center gap-xs ${
                            h.query === activeQuery
                              ? "bg-light-primary-soft border-light-primary text-light-on-primary-soft"
                              : "bg-light-surface border-light-border text-light-text hover:border-light-primary"
                          }`}
                        >
                          <span className="w-sm h-sm rounded-full bg-success" aria-hidden="true" />
                          <span>{h.query}</span>
                        </button>
                      ))}
                    </>
                  ) : (
                    <span className="font-body text-body-md text-light-text-muted">No concepts recorded yet.</span>
                  )}
                </div>
              </section>
            </>
          )}

          {activeMode === "syllabus" && (
            <>
              <form
                onSubmit={handlePasteSyllabus}
                className="bg-light-surface border border-light-border rounded-md p-lg flex flex-col gap-md shadow-sm"
              >
                <label htmlFor="syllabus-textarea" className="font-headline text-headline-sm text-light-text">
                  Paste Syllabus Topics
                </label>
                <textarea
                  id="syllabus-textarea"
                  rows={3}
                  value={syllabusText}
                  onChange={(e) => setSyllabusText(e.target.value)}
                  placeholder="Paste one topic per line (optional: 'Topic Name | 1.5 hrs')"
                  className="w-full p-md rounded-sm border border-light-border bg-light-bg text-body-md"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="min-h-5xl px-xl rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
                  >
                    Generate Topic Tree
                  </button>
                </div>
              </form>

              <div className="flex flex-col gap-md">
                {stageTopics.length > 0 ? (
                  stageTopics.map((t) => {
                    const hrs = (t.estimatedMinutes / 60).toFixed(1);
                    const isSelected = activeTopic && t.id === activeTopic.id;
                    const isWeak = state.weakTopics.includes(t.id);
                    return (
                      <article
                        key={t.id}
                        className={`bg-light-surface border ${
                          isSelected ? "border-light-primary" : "border-light-border"
                        } rounded-md p-lg flex flex-col gap-md shadow-sm`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-md">
                          <button
                            type="button"
                            onClick={() => setSelectedTopicId(t.id)}
                            className="text-left flex-1 min-w-[200px]"
                          >
                            <div className="flex flex-wrap items-center gap-sm mb-xs">
                              <span className="font-label text-label-sm text-light-text-muted">
                                {t.subject} · {hrs} hrs
                              </span>
                              {t.spacedRepetitionDue && (
                                <span className="px-sm py-xs rounded-full bg-warning text-on-warning font-label text-label-sm">
                                  Spaced Repetition: Due for Review
                                </span>
                              )}
                              {isWeak && (
                                <span className="px-sm py-xs rounded-full bg-danger text-on-danger font-label text-label-sm">
                                  Weak Topic (&lt;60%)
                                </span>
                              )}
                            </div>
                            <h3 className="font-headline text-headline-sm text-light-text hover:text-light-primary">
                              {t.title}
                            </h3>
                          </button>
                          <div className="flex flex-wrap gap-xs">
                            {["Not Started", "In Progress", "Done"].map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => {
                                  updateTopicStatus(t.id, st);
                                  if (st === "Done") {
                                    showToast("Lesson completed! +50 XP awarded and linked Goal updated.");
                                  }
                                }}
                                className={`min-h-5xl px-md rounded-sm border font-label text-label-sm ${
                                  t.status === st
                                    ? "bg-light-primary text-light-on-primary border-light-primary"
                                    : "bg-light-surface border-light-border text-light-text hover:border-light-primary"
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>
                      </article>
                    );
                  })
                ) : (
                  <div className="bg-light-surface border border-light-border rounded-md p-3xl text-center flex flex-col items-center gap-md">
                    <span className="material-symbols-outlined text-headline-lg text-light-text-muted" aria-hidden="true">
                      menu_book
                    </span>
                    <p className="font-headline text-headline-md text-light-text">
                      No syllabus topics yet for {state.lifeStage}
                    </p>
                    <p className="font-body text-body-md text-light-text-muted">
                      Paste topics above or create a Learning Goal in Goals to populate your syllabus tree.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}

          {activeMode === "quiz" &&
            (quizTopic ? (
              <div className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-md">
                  <label className="font-label text-label-md text-light-text" htmlFor="quiz-topic-select">
                    Topic:
                  </label>
                  <select
                    id="quiz-topic-select"
                    value={quizTopic.id}
                    onChange={(e) => {
                      setActiveQuizTopicId(e.target.value);
                      setQuizSelections({});
                    }}
                    className="flex-1 min-h-5xl px-md rounded-sm border border-light-border bg-light-bg font-body text-body-md"
                  >
                    {stageTopics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                <form onSubmit={handleQuizSubmit} className="flex flex-col gap-xl">
                  {quizQuestions.map((item, idx) => {
                    const chosen = quizSelections[idx];
                    const hasChosen = chosen !== undefined;
                    const isCorrect = hasChosen && chosen === item.ans;
                    return (
                      <fieldset key={idx} className="flex flex-col gap-sm p-lg rounded-md bg-light-bg border border-light-border">
                        <legend className="font-headline text-headline-sm text-light-text mb-xs">
                          {idx + 1}. {item.q}
                        </legend>
                        {item.opts.map((opt, oIdx) => (
                          <label key={oIdx} className="flex items-center gap-sm font-body text-body-md text-light-text cursor-pointer">
                            <input
                              type="radio"
                              name={`q-${idx}`}
                              value={oIdx}
                              checked={chosen === oIdx}
                              onChange={() => setQuizSelections((prev) => ({ ...prev, [idx]: oIdx }))}
                              required
                              className="text-light-primary focus:ring-light-primary"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                        {hasChosen && (
                          <div
                            className={`mt-xs p-sm rounded-sm border ${
                              isCorrect ? "bg-light-primary-soft border-success" : "bg-light-surface border-danger"
                            } font-body text-body-md text-light-text`}
                          >
                            <strong>{isCorrect ? "Correct:" : "Explanation:"}</strong> {item.exp}
                          </div>
                        )}
                      </fieldset>
                    );
                  })}
                  <div className="flex items-center gap-md">
                    <button
                      type="submit"
                      className="min-h-5xl px-2xl rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-lg"
                    >
                      Submit 4-Question Quiz
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuizSelections({})}
                      className="min-h-5xl px-lg rounded-sm border border-light-border bg-light-surface font-label text-label-md"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="bg-light-surface border border-light-border rounded-md p-3xl text-center flex flex-col items-center gap-md">
                <span className="material-symbols-outlined text-headline-lg text-light-text-muted" aria-hidden="true">
                  quiz
                </span>
                <p className="font-headline text-headline-md text-light-text">No quizzes available yet</p>
                <p className="font-body text-body-md text-light-text-muted">
                  Add a syllabus topic first to launch a 4-question topic quiz.
                </p>
              </div>
            ))}
        </div>

        {/* Right Context Panel */}
        <aside
          aria-label="Learn context panel"
          className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-lg shadow-sm"
        >
          {activeMode === "explore" && (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md text-light-text">Sources (0)</h2>
                <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-light-surface-2 border border-light-border font-label text-label-sm text-light-text-muted">
                  <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                    verified
                  </span>
                  <span>Credibility Panel</span>
                </span>
              </div>
              <p className="font-body text-body-md text-light-text-muted">
                Verified source citations for your searched topics will appear here once connected.
              </p>
              {!syllabusAllowed && (
                <div className="p-md rounded-md bg-light-surface-2 border border-light-border font-body text-body-md text-light-text-muted">
                  Syllabus &amp; Quiz modes are only shown for <strong>Child</strong> and <strong>Student</strong> stages.
                </div>
              )}
            </>
          )}

          {activeMode === "syllabus" &&
            (activeTopic ? (
              <>
                <div className="flex items-center justify-between gap-sm">
                  <h2 className="font-headline text-headline-md text-light-text">Lesson View</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveQuizTopicId(activeTopic.id);
                      setQuizSelections({});
                      setActiveMode("quiz");
                    }}
                    className="px-md py-xs rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-sm"
                  >
                    Take Topic Quiz
                  </button>
                </div>
                <p className="font-headline text-headline-sm text-light-primary">{activeTopic.title}</p>
                <p className="font-body text-body-md text-light-text">{activeTopic.lessonSummary}</p>

                <div className="p-md rounded-md bg-light-surface-2 border border-light-border">
                  <p className="font-label text-label-sm text-light-text mb-xs">Real-World Analogy</p>
                  <p className="font-body text-body-md text-light-text-muted">{activeTopic.analogy}</p>
                </div>

                <div>
                  <p className="font-label text-label-md text-light-text mb-xs">Key Points</p>
                  <ul className="flex flex-col gap-xs font-body text-body-md text-light-text-muted">
                    {(activeTopic.keyPoints || []).map((kp, idx) => (
                      <li key={idx}>• {kp}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-md border-t border-light-border flex flex-col gap-sm">
                  <p className="font-label text-label-md text-light-text">Ask a Doubt in Context</p>
                  <div className="flex flex-col gap-xs max-h-40 overflow-y-auto">
                    {activeTopic.doubts && activeTopic.doubts.length > 0 ? (
                      activeTopic.doubts.map((d, idx) => (
                        <div key={idx} className="p-sm rounded-sm bg-light-bg border border-light-border font-body text-body-md">
                          <strong>Q:</strong> {d.q}
                          <br />
                          <strong>A:</strong> {d.a}
                        </div>
                      ))
                    ) : (
                      <p className="font-body text-body-md text-light-text-muted">No doubts asked yet for this lesson.</p>
                    )}
                  </div>
                  <form onSubmit={handleDoubtSubmit} className="flex gap-xs">
                    <input
                      type="text"
                      required
                      value={doubtInput}
                      onChange={(e) => setDoubtInput(e.target.value)}
                      placeholder={`Ask about ${activeTopic.title}...`}
                      className="flex-1 min-h-5xl px-md rounded-sm border border-light-border bg-light-bg text-body-md"
                    />
                    <button
                      type="submit"
                      className="min-h-5xl px-md rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                    >
                      Send
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <p className="font-body text-body-md text-light-text-muted">
                Select or add a syllabus topic to open its lesson view.
              </p>
            ))}

          {activeMode === "quiz" && (
            <>
              <h2 className="font-headline text-headline-md text-light-text">
                Score History ({stageQuizHistory.length})
              </h2>
              {stageQuizHistory.length > 0 ? (
                <div className="flex flex-col gap-md">
                  {stageQuizHistory.slice(0, 5).map((q) => {
                    const pct = Math.round((q.score / q.total) * 100);
                    return (
                      <div
                        key={q.id}
                        className="p-md rounded-md border border-light-border bg-light-bg flex items-center justify-between gap-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-label text-label-md text-light-text truncate">{q.topicTitle}</p>
                          <p className="font-label text-label-sm text-light-text-muted">
                            {q.date} · {pct}%
                          </p>
                        </div>
                        <span
                          className={`font-headline text-headline-sm ${
                            pct < 60 ? "text-danger" : "text-light-primary"
                          } tabular-nums`}
                        >
                          {q.score}/{q.total}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="font-body text-body-md text-light-text-muted">No quizzes completed yet.</p>
              )}

              <div className="pt-md border-t border-light-border">
                <h3 className="font-label text-label-md text-light-text mb-xs">Weak Topics (&lt;60%)</h3>
                {weakList.length > 0 ? (
                  <ul className="flex flex-col gap-xs font-body text-body-md text-danger">
                    {weakList.map((t) => (
                      <li key={t.id}>• {t.title}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-body text-body-md text-success">No weak topics flagged.</p>
                )}
              </div>
            </>
          )}
        </aside>
      </main>
    </>
  );
}
