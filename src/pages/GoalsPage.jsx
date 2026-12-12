import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { generateGeminiJson } from "../lib/gemini";
import { useAuth } from "../context/AuthContext";
import { syncPeerProfile } from "../features/network/services/networkStore";
import AppShell from "../components/AppShell";

const CATEGORIES = ["All", "Learning", "Career", "Financial", "Health", "Personal"];

function suggestSteps(title, category) {
  if (category === "Financial") {
    return {
      prepOverview: `Build a clear monthly saving and expense plan to achieve "${title}" on schedule without lifestyle stress.`,
      milestones: [
        "Phase 1 (Weeks 1–2): Baseline audit & monthly target",
        "Phase 2 (Month 1): Automate transfers & cut idle subscriptions",
        "Phase 3 (Midpoint): Review allocation & rebalance",
        "Phase 4 (Final Month): Verify goal corpus completion",
      ],
      weeklySteps: [
        `Set a monthly target for "${title}"`,
        "Log all fixed bills and subscriptions in Money",
        "Automate a recurring savings transfer on payday",
        "Review savings pace at the end of each week",
      ],
      cheaperFasterHack:
        "Automating a small transfer on payday is usually faster and cheaper than relying on leftover cash.",
      recommendedResources: [
        "SEBI Investor Portal (free basics)",
        "AMFI India Direct Plan guide",
        "Income Tax India e-Filing calendar",
      ],
      linkTo: "/app/money",
      linkLabel: "Open Money tracker",
    };
  }
  if (category === "Career") {
    return {
      prepOverview: `Combine focused skill building with targeted networking to reach "${title}" ahead of your deadline.`,
      milestones: [
        "Phase 1 (Weeks 1–2): Skill gap audit & resume refresh",
        "Phase 2 (Weeks 3–4): Complete 1 proof-of-work project",
        "Phase 3 (Month 2): Reach out to mentors & apply",
        "Phase 4 (Final Weeks): Mock interviews & follow-ups",
      ],
      weeklySteps: [
        `List 3 required skills for "${title}" in your Profile`,
        "Shortlist 2 matching opportunities in World",
        "Reach out to 1 mentor or peer in Network",
        "Complete 1 portfolio or interview practice block",
      ],
      cheaperFasterHack:
        "Warm introductions from peers in your domain shorten job searches significantly compared to cold applying.",
      recommendedResources: [
        "Unstop / Devfolio (competitions & hackathons)",
        "LinkedIn Career Explorer",
        "GitHub Open Source contributions",
      ],
      linkTo: "/app/world",
      linkLabel: "Explore Opportunities",
    };
  }
  return {
    prepOverview: `Break "${title}" into structured learning blocks with active recall and weekly quizzes to build lasting mastery.`,
    milestones: [
      `Phase 1 (Week 1): Core syllabus & baseline check for ${title}`,
      "Phase 2 (Weeks 2–3): Deep concept study & notes",
      "Phase 3 (Week 4): Practice problems & topic quizzes",
      "Phase 4 (Final Week): Spaced repetition & weak-topic review",
    ],
    weeklySteps: [
      `Break "${title}" into 25-minute focused sessions`,
      "Track each topic in Learn → Syllabus",
      "Summarize key concepts in your own words",
      "Test yourself weekly to lock it in",
    ],
    cheaperFasterHack:
      "Short daily sessions using free NPTEL, NCERT, or official docs with spaced repetition beat paid cramming.",
    recommendedResources: [
      "NPTEL / SWAYAM (free Indian academic lectures)",
      "Encyclopaedia Britannica / Wikipedia",
      "MIT OpenCourseWare",
    ],
    linkTo: "/app/learn",
    linkLabel: "Open Learn",
  };
}

async function generateAiGoalPlan({ title, category, deadline, stage }) {
  const stageLabel = stage || "student";
  const deadlineText = deadline ? `Target deadline: ${deadline}.` : "No fixed deadline yet (suggest realistic timeframes).";

  const prompt = `You are CareerMitra's expert goal coach. Create a tailored, practical preparation plan for an Indian user in the "${stageLabel}" life stage.
Goal Name: "${title}"
Category: "${category}"
${deadlineText}

Return ONLY valid JSON with this exact shape (no markdown fences):
{
  "prepOverview": "Concise 2-3 sentence strategy tailored specifically to this goal, timeline, and life stage.",
  "milestones": ["Phase 1 (timeframe): ...", "Phase 2 (timeframe): ...", "Phase 3 (timeframe): ...", "Phase 4 (timeframe): ..."],
  "weeklySteps": ["Concrete action 1", "Concrete action 2", "Concrete action 3", "Concrete action 4", "Concrete action 5"],
  "cheaperFasterHack": "Practical tip on free resources (e.g. NPTEL, official portals, open-source prep) or faster execution.",
  "recommendedResources": ["Specific reputable resource 1", "Specific reputable resource 2", "Specific reputable resource 3"]
}`;

  const gemini = await generateGeminiJson(prompt, { temperature: 0.4 });
  if (!gemini) return null;

  const fallback = suggestSteps(title, category);
  return {
    prepOverview: gemini.prepOverview || fallback.prepOverview,
    milestones:
      Array.isArray(gemini.milestones) && gemini.milestones.length
        ? gemini.milestones.slice(0, 4)
        : fallback.milestones,
    weeklySteps:
      Array.isArray(gemini.weeklySteps) && gemini.weeklySteps.length
        ? gemini.weeklySteps.slice(0, 6)
        : fallback.weeklySteps,
    cheaperFasterHack: gemini.cheaperFasterHack || fallback.cheaperFasterHack,
    recommendedResources:
      Array.isArray(gemini.recommendedResources) && gemini.recommendedResources.length
        ? gemini.recommendedResources.slice(0, 3)
        : fallback.recommendedResources,
    linkTo: fallback.linkTo,
    linkLabel: fallback.linkLabel,
    aiModel: gemini._model || "gemini-3.5-flash",
  };
}

function normalizeSteps(goal) {
  const raw = goal.weeklySteps || goal.steps || [];
  return raw.map((s, idx) =>
    typeof s === "string"
      ? { id: `step-${idx}`, title: s, done: false }
      : { id: s.id || `step-${idx}`, title: s.title || String(s), done: Boolean(s.done) }
  );
}

export default function GoalsPage() {
  const { user, profile, saveProfile, showToast } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Learning");
  const [deadline, setDeadline] = useState("");
  const [aiPlanPreview, setAiPlanPreview] = useState(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expandedIds, setExpandedIds] = useState({});

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const q = query(collection(db, "users", user.uid, "goals"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        if (!active) return;
        setGoals(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const handleGeneratePreview = async () => {
    const t = title.trim();
    if (!t) {
      showToast("Please name your goal first.", "error");
      return;
    }
    setGeneratingPlan(true);
    try {
      const plan = (await generateAiGoalPlan({ title: t, category, deadline, stage: profile?.stage })) || {
        ...suggestSteps(t, category),
        aiModel: "fallback",
      };
      setAiPlanPreview(plan);
      showToast(
        plan.aiModel === "fallback"
          ? "Using structured fallback plan (check VITE_GEMINI_API_KEY)."
          : `Tailored AI plan ready (${plan.aiModel})!`
      );
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!user) return;
    const t = title.trim();
    if (!t) {
      showToast("Please name your goal first.", "error");
      return;
    }
    setSaving(true);
    try {
      let plan = aiPlanPreview;
      if (!plan) {
        setGeneratingPlan(true);
        plan = (await generateAiGoalPlan({ title: t, category, deadline, stage: profile?.stage })) || {
          ...suggestSteps(t, category),
          aiModel: "fallback",
        };
        setGeneratingPlan(false);
      }

      const weeklySteps = (plan.weeklySteps || []).map((s, idx) => ({
        id: `w-${Date.now()}-${idx}`,
        title: typeof s === "string" ? s : s.title,
        done: false,
      }));

      const item = {
        title: t,
        category,
        deadline: deadline || "",
        progress: 0,
        prepOverview: plan.prepOverview,
        milestones: plan.milestones,
        weeklySteps,
        steps: weeklySteps.map((s) => s.title),
        tip: plan.cheaperFasterHack,
        cheaperFasterHack: plan.cheaperFasterHack,
        recommendedResources: plan.recommendedResources || [],
        linkTo: plan.linkTo,
        linkLabel: plan.linkLabel,
        aiModel: plan.aiModel || "fallback",
        createdAt: new Date().toISOString(),
      };

      const ref = await addDoc(collection(db, "users", user.uid, "goals"), item);
      const nextGoals = [{ id: ref.id, ...item }, ...goals];
      setGoals(nextGoals);

      // Auto-sync Learning goals & milestones to Learn → Syllabus
      if (category === "Learning") {
        const syllabusItems = [t, ...(plan.milestones || []).slice(0, 3)];
        for (const topicTitle of syllabusItems) {
          await addDoc(collection(db, "users", user.uid, "syllabus"), {
            title: topicTitle,
            status: "Not Started",
            minutes: 30,
            linkedGoalId: ref.id,
            createdAt: new Date().toISOString(),
          }).catch(() => {});
        }
      }

      if (profile?.communityDiscoverable) {
        void syncPeerProfile(user.uid, profile, {
          publicGoals: nextGoals.slice(0, 20).map((g) => ({
            title: g.title,
            category: g.category || "General",
            progress: g.progress || 0,
          })),
        });
      }
      setTitle("");
      setDeadline("");
      setAiPlanPreview(null);
      showToast(
        category === "Learning"
          ? "AI Goal plan created & synced to Learn → Syllabus!"
          : "Goal created with AI preparation plan!"
      );
    } catch (err) {
      console.error(err);
      showToast("Could not create goal.", "error");
    } finally {
      setGeneratingPlan(false);
      setSaving(false);
    }
  };

  const handleToggleWeeklyStep = async (goal, stepId) => {
    if (!user) return;
    const currentSteps = normalizeSteps(goal);
    const updatedSteps = currentSteps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s));
    const doneCount = updatedSteps.filter((s) => s.done).length;
    const nextProgress = updatedSteps.length ? Math.round((doneCount / updatedSteps.length) * 100) : goal.progress || 0;
    const toggledNowDone = updatedSteps.find((s) => s.id === stepId)?.done;

    try {
      await updateDoc(doc(db, "users", user.uid, "goals", goal.id), {
        weeklySteps: updatedSteps,
        progress: nextProgress,
      });
      setGoals((prev) =>
        prev.map((g) => (g.id === goal.id ? { ...g, weeklySteps: updatedSteps, progress: nextProgress } : g))
      );
      if (toggledNowDone) {
        await saveProfile({ xp: (profile?.xp || 0) + 15 }).catch(() => {});
        showToast(nextProgress === 100 ? "Goal completed & archived! +15 XP" : "Step completed! +15 XP");
      }
    } catch {
      showToast("Could not update step.", "error");
    }
  };

  const handleStep = async (goal) => {
    if (!user) return;
    const next = Math.min(100, (goal.progress || 0) + 25);
    try {
      await updateDoc(doc(db, "users", user.uid, "goals", goal.id), { progress: next });
      const nextGoals = goals.map((g) => (g.id === goal.id ? { ...g, progress: next } : g));
      setGoals(nextGoals);
      if (profile?.communityDiscoverable) {
        void syncPeerProfile(user.uid, profile, {
          publicGoals: nextGoals.slice(0, 20).map((g) => ({
            title: g.title,
            category: g.category || "General",
            progress: g.progress || 0,
          })),
        });
      }
      if (next > (goal.progress || 0)) {
        await saveProfile({ xp: (profile?.xp || 0) + 25 }).catch(() => {});
        showToast(next === 100 ? "Goal completed & archived! +25 XP" : "Progress updated! +25 XP");
      }
    } catch {
      showToast("Could not update progress.", "error");
    }
  };

  const handleDelete = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "goals", id));
      const nextGoals = goals.filter((g) => g.id !== id);
      setGoals(nextGoals);
      if (profile?.communityDiscoverable) {
        void syncPeerProfile(user.uid, profile, {
          publicGoals: nextGoals.slice(0, 20).map((g) => ({
            title: g.title,
            category: g.category || "General",
            progress: g.progress || 0,
          })),
        });
      }
      showToast("Goal removed.");
    } catch {
      showToast("Could not remove goal.", "error");
    }
  };

  const visibleGoals = goals.filter((g) => {
    if ((g.progress || 0) >= 100) return false;
    if (filter !== "All" && g.category !== filter) return false;
    return true;
  });

  return (
    <AppShell
      active="goals"
      headerTitle="Goals"
      headerSubtitle="AI-powered preparation plans broken into calm weekly steps"
      headerRight={
        <button
          type="button"
          onClick={() => setShowArchived((p) => !p)}
          className="cm-btn cm-btn-secondary"
        >
          {showArchived ? "Active goals" : "Archive"}
        </button>
      }
    >
      {/* Create Goal */}
      {!showArchived && (
        <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
          <h2 className="font-headline text-headline-md font-bold cm-text">Create a goal</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-4 gap-md items-end">
            <div className="md:col-span-2">
              <label className="cm-label" htmlFor="goals-title">
                Goal name
              </label>
              <input
                id="goals-title"
                type="text"
                className="cm-input"
                maxLength={100}
                placeholder="e.g. Crack JEE Mains 2027 or Save ₹1,00,000 emergency fund"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="cm-label" htmlFor="goals-cat">
                Category
              </label>
              <select
                id="goals-cat"
                className="cm-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="cm-label" htmlFor="goals-date">
                Deadline
              </label>
              <input
                id="goals-date"
                type="date"
                className="cm-input"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
            <div className="md:col-span-4 flex flex-wrap items-center gap-sm">
              <button
                type="button"
                onClick={handleGeneratePreview}
                disabled={generatingPlan || saving}
                className="cm-btn cm-btn-secondary inline-flex items-center gap-xs"
              >
                <span className="material-symbols-outlined text-body-lg cm-ink" aria-hidden="true">
                  auto_awesome
                </span>
                <span>{generatingPlan ? "Generating AI plan…" : "Generate AI Plan"}</span>
              </button>
              <button type="submit" disabled={saving || generatingPlan} className="cm-btn cm-btn-primary">
                {saving || generatingPlan ? "Creating with AI plan…" : "Create goal with AI plan"}
              </button>
            </div>
          </form>

          {aiPlanPreview && (
            <div className="p-lg rounded-md cm-surface-2 border cm-border flex flex-col gap-md">
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <span className="font-label text-label-md cm-text">AI Plan Preview</span>
                <span className="cm-pill font-label text-label-sm cm-muted">
                  {aiPlanPreview.aiModel === "fallback" ? "Fallback Template" : aiPlanPreview.aiModel}
                </span>
              </div>
              <p className="font-body text-body-md cm-text">{aiPlanPreview.prepOverview}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                <div>
                  <p className="font-label text-label-sm cm-text mb-xs">Milestones</p>
                  <ul className="flex flex-col gap-xs font-body text-body-md cm-muted">
                    {aiPlanPreview.milestones.map((m, i) => (
                      <li key={i}>• {m}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-label text-label-sm cm-text mb-xs">Weekly Action Checklist</p>
                  <ul className="flex flex-col gap-xs font-body text-body-md cm-muted">
                    {aiPlanPreview.weeklySteps.map((s, i) => (
                      <li key={i}>☐ {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="p-md rounded-sm cm-surface border cm-border font-body text-body-md cm-muted">
                <strong className="cm-text">Cheaper / Faster Way:</strong> {aiPlanPreview.cheaperFasterHack}
              </div>
              {aiPlanPreview.recommendedResources?.length > 0 && (
                <div>
                  <p className="font-label text-label-sm cm-text mb-xs">Recommended Resources</p>
                  <div className="flex flex-wrap gap-xs">
                    {aiPlanPreview.recommendedResources.map((r, i) => (
                      <span key={i} className="cm-pill font-label text-label-sm cm-text">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Category Filter Chips */}
      <div className="flex flex-wrap gap-sm">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilter(c)}
            className={`cm-pill cursor-pointer ${
              filter === c ? "cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]" : ""
            }`}
          >
            <span className="font-label text-label-md">{c}</span>
          </button>
        ))}
      </div>

      {/* Goals List */}
      {loading ? (
        <div className="cm-card p-2xl">
          <p className="font-body text-body-md cm-muted">Loading goals…</p>
        </div>
      ) : visibleGoals.length === 0 ? (
        <div className="cm-card p-3xl text-center">
          <p className="font-body text-body-lg cm-muted">
            No active goals here yet. Create one above to get started.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-xl">
          {visibleGoals.map((g) => {
            const fallback = suggestSteps(g.title, g.category);
            const prepOverview = g.prepOverview || fallback.prepOverview;
            const milestones = g.milestones || fallback.milestones;
            const weeklySteps = normalizeSteps(g.weeklySteps || g.steps ? g : { steps: fallback.weeklySteps });
            const tip = g.cheaperFasterHack || g.tip || fallback.cheaperFasterHack;
            const resources = g.recommendedResources || fallback.recommendedResources;
            const linkTo = g.linkTo || fallback.linkTo;
            const linkLabel = g.linkLabel || fallback.linkLabel;
            const isExpanded = Boolean(expandedIds[g.id]);

            return (
              <article key={g.id} className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
                <div className="flex items-start justify-between gap-md">
                  <div>
                    <span className="cm-pill font-label text-label-sm mb-sm">{g.category}</span>
                    <h3 className="font-headline text-headline-md font-bold cm-text">{g.title}</h3>
                    {g.deadline && (
                      <p className="font-body text-body-md cm-muted mt-xs">Target: {g.deadline}</p>
                    )}
                  </div>
                  <span className="font-mono text-headline-sm font-bold cm-ink cm-num">
                    {g.progress || 0}%
                  </span>
                </div>

                <div className="w-full h-2.5 rounded-full cm-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full cm-primary transition-all duration-300"
                    style={{ width: `${g.progress || 0}%` }}
                  />
                </div>

                <p className="font-body text-body-md cm-text">{prepOverview}</p>

                <div className="p-md rounded-sm cm-surface-2 border cm-border font-body text-body-md cm-muted">
                  <strong className="cm-text">Cheaper / Faster Way:</strong> {tip}
                </div>

                <div className="flex flex-col gap-xs">
                  <div className="flex items-center justify-between">
                    <p className="font-label text-label-md cm-text">Weekly Action Checklist</p>
                    <button
                      type="button"
                      onClick={() => setExpandedIds((prev) => ({ ...prev, [g.id]: !prev[g.id] }))}
                      className="font-label text-label-sm cm-ink hover:underline"
                    >
                      {isExpanded ? "Hide milestones & resources" : "Show milestones & resources"}
                    </button>
                  </div>
                  <ul className="flex flex-col gap-xs font-body text-body-md cm-muted">
                    {weeklySteps.map((s) => (
                      <li key={s.id}>
                        <label className="flex items-start gap-sm cursor-pointer">
                          <input
                            type="checkbox"
                            checked={s.done}
                            onChange={() => handleToggleWeeklyStep(g, s.id)}
                            className="mt-1 rounded"
                          />
                          <span className={s.done ? "line-through opacity-60" : "cm-text"}>{s.title}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>

                {isExpanded && (
                  <div className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-md">
                    <div>
                      <p className="font-label text-label-sm cm-text mb-xs">Milestones</p>
                      <ul className="flex flex-col gap-xs font-body text-body-md cm-muted">
                        {milestones.map((m, idx) => (
                          <li key={idx}>• {m}</li>
                        ))}
                      </ul>
                    </div>
                    {resources?.length > 0 && (
                      <div>
                        <p className="font-label text-label-sm cm-text mb-xs">Recommended Resources</p>
                        <div className="flex flex-wrap gap-xs">
                          {resources.map((r, idx) => (
                            <span key={idx} className="cm-pill font-label text-label-sm cm-text">
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-auto pt-md border-t cm-border flex flex-wrap items-center justify-between gap-sm">
                  <div className="flex items-center gap-sm">
                    {!showArchived && (
                      <button
                        type="button"
                        onClick={() => handleStep(g)}
                        className="cm-btn cm-btn-primary !min-h-[40px] !py-xs !px-md font-label text-label-md"
                      >
                        +25% check-in
                      </button>
                    )}
                    <Link to={linkTo} className="font-label text-label-md cm-ink hover:underline px-sm">
                      {linkLabel}
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(g.id)}
                    className="font-label text-label-sm cm-muted hover:[color:var(--danger)]"
                  >
                    Remove
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
