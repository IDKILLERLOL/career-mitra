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
import { apiAuthHeaders } from "../lib/apiAuth";
import { useAuth } from "../context/AuthContext";
import { generateGoalRoadmap as buildLocalGoalRoadmap } from "../lib/goalEngine";
import { syncPeerProfile } from "../features/network/services/networkStore";
import AppShell from "../components/AppShell";
import GoalCompletionModal from "../components/GoalCompletionModal";
import GoalRoadmap, { GoalRecommendations } from "../components/GoalRoadmap";
import { monitorGoalProgress } from "../services/goals/goalMonitor";

const CATEGORIES = ["All", "Learning", "Career", "Financial", "Health", "Personal"];
const SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced"];

function computeTimelineText(deadline) {
  if (!deadline) return "No fixed deadline specified (plan across realistic weekly phases).";
  const target = new Date(deadline);
  if (Number.isNaN(target.getTime())) return `Target deadline: ${deadline}.`;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.max(1, Math.round((target.getTime() - today.getTime()) / 86400000));
  const diffWeeks = Math.max(1, Math.round(diffDays / 7));
  return `${diffDays} days (~${diffWeeks} weeks) remaining until ${deadline}.`;
}

async function requestClientGeminiRoadmap({ title, category, skillLevel, currentContext, deadline, stage, existingSkills }) {
  const timeline = computeTimelineText(deadline);
  const skillsText = Array.isArray(existingSkills) && existingSkills.length ? existingSkills.join(", ") : "None listed";
  const contextText = currentContext?.trim() ? currentContext.trim() : "None specified";

  const prompt = `You are CareerMitra's expert Indian mentor and strategist. Design a deeply specialized, concrete, non-generic roadmap for this EXACT goal:
- Goal Name: "${title}"
- Category: "${category}"
- Life Stage: "${stage || "student"}"
- Skill Level: "${skillLevel || "Beginner"}"
- Existing Skills: ${skillsText}
- User Context: ${contextText}
- Timeline: ${timeline}

STRICT RULES:
- NEVER write generic boilerplate such as "Research the topic", "Make a study schedule", "Practice consistently", "Review and improve", or "Follow the plan".
- Name EXACT subjects, exam patterns, formulas, financial instruments, tools, platforms, or monthly Rupee calculations specific to "${title}".
- Calculate numbers precisely where applicable (e.g., for savings goals, compute exact monthly SIP/RD amounts; for exam goals like GATE/NEET/JEE/UPSC, name exact high-weightage subjects, PYQ targets, and mock test cadence).
- Ensure all milestones fit realistically within the exact timeline (${timeline}).

Return ONLY valid JSON matching this exact structure (no markdown fences):
{
  "prepOverview": "Sharp 3-4 sentence strategy mentioning exact exam patterns, skills, financial instruments, or milestones specific to this goal and timeline.",
  "prerequisitesIntro": "1-2 sentences explaining why the foundational concepts below come first.",
  "prerequisites": [
    {
      "concept": "Specific foundational concept",
      "whyNeeded": "Concrete reason it matters for this goal",
      "alreadyCovered": false,
      "resourceTitle": "Specific free resource name",
      "resourceUrl": "https://..."
    }
  ],
  "milestones": [
    {
      "phase": "Phase 1 (exact weeks/dates within timeline)",
      "title": "Concrete phase title",
      "whyThisOrder": "Why this comes at this point in the timeline",
      "measurableOutcome": "Exact measurable exit criterion (score, amount, deliverable)",
      "tasks": [
        {
          "title": "Hyper-specific actionable task naming exact topic/tool/number",
          "exercise": "Concrete practice drill or action",
          "resourceTitle": "Exact resource name",
          "resourceUrl": "https://..."
        }
      ]
    }
  ],
  "weeklySteps": [
    "5-6 hyper-specific actionable checklist tasks with exact topics, tools, platforms, or Rupee/problem targets"
  ],
  "cheaperFasterHack": "Specific high-leverage shortcut naming exact free Indian/global resources (e.g., NPTEL, GeeksforGeeks, GATE Overflow, Zerodha Varsity, RBI/SEBI portals, govt schemes).",
  "recommendedResources": [
    "Specific book, course, website, or tool 1",
    "Specific book, course, website, or tool 2",
    "Specific book, course, website, or tool 3"
  ]
}`;

  return generateGeminiJson(prompt, { temperature: 0.35 });
}

async function requestGoalRoadmap(payload) {
  try {
    const res = await fetch("/api/goal-ai?action=roadmap", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await apiAuthHeaders()) },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      if (import.meta.env.DEV) {
        console.warn(`[Goals] /api/goal-ai returned ${res.status}; falling back.`);
      }
      return null;
    }
    const data = await res.json();
    return data?.roadmap || null;
  } catch (err) {
    if (import.meta.env.DEV) {
      console.warn("[Goals] /api/goal-ai request failed:", err);
    }
    return null;
  }
}

function roadmapToPlan(roadmap, category) {
  const path = roadmap?.paths?.[0];
  const linkTo = category === "Financial" ? "/app/finance" : category === "Career" ? "/opportunities" : "/app/learn";
  const linkLabel = category === "Financial" ? "Open Finance tracker" : category === "Career" ? "Explore Opportunities" : "Open Learn";
  if (!path) return null;
  const milestones = [{
    id: `roadmap-${path.id}`,
    phase: path.title,
    title: path.focus || path.summary || path.title,
    whyThisOrder: path.summary || "Complete these steps in order.",
    measurableOutcome: roadmap.end?.description || "Complete the route and submit evidence.",
    done: false,
    tasks: (path.steps || []).map((step, index) => ({
      id: `roadmap-${path.id}-${step.id || index}`,
      title: step.title,
      exercise: `${step.description || "Complete this step."}${step.successCheck ? ` Done when: ${step.successCheck}` : ""}`,
      resourceTitle: step.resources?.[0]?.title || "Open the recommended resource",
      resourceUrl: step.resources?.[0]?.url || "",
      done: false,
    })),
  }];
  return {
    overview: `${roadmap.start?.description || "Start here."} ${roadmap.end?.description || "Finish with a verified outcome."}`,
    prepOverview: `${roadmap.start?.description || "Start here."} ${roadmap.end?.description || "Finish with a verified outcome."}`,
    prerequisitesIntro: "This route was generated from the goal and grounded with current web sources.",
    prerequisites: [],
    milestones,
    steps: milestones[0].tasks.map((task) => task.title),
    weeklySteps: milestones[0].tasks.map((task) => task.title),
    tip: path.focus || path.summary || "Complete one step at a time and keep evidence.",
    cheaperFasterHack: path.focus || "Use the linked official resources before paid alternatives.",
    recommendedResources: (path.steps || []).flatMap((step) => step.resources || []).map((resource) => resource.title).filter(Boolean).slice(0, 6),
    aiModel: "gemini-grounded-goal-ai",
    linkTo,
    linkLabel,
  };
}

function normalizeRoadmapResponse(aiRoadmap, category) {
  if (!aiRoadmap || !Array.isArray(aiRoadmap.milestones) || aiRoadmap.milestones.length === 0) {
    return null;
  }
  const linkTo =
    category === "Financial"
      ? "/app/finance"
      : category === "Career"
      ? "/opportunities"
      : "/app/learn";
  const linkLabel =
    category === "Financial"
      ? "Open Finance tracker"
      : category === "Career"
      ? "Explore Opportunities"
      : "Open Learn";

  const milestones = aiRoadmap.milestones.map((m, mIdx) => ({
    id: `m-${mIdx + 1}-${Date.now()}`,
    phase: String(m.phase || `Milestone ${mIdx + 1}`),
    title: String(m.title || `Milestone ${mIdx + 1}`),
    whyThisOrder: String(m.whyThisOrder || ""),
    measurableOutcome: String(m.measurableOutcome || ""),
    done: false,
    tasks: (Array.isArray(m.tasks) ? m.tasks : []).map((t, tIdx) => ({
      id: `m-${mIdx + 1}-t-${tIdx + 1}-${Date.now()}`,
      title: String(t.title || t),
      exercise: String(t.exercise || ""),
      resourceTitle: String(t.resourceTitle || ""),
      resourceUrl: String(t.resourceUrl || ""),
      done: false,
    })),
  }));

  const overviewText = String(aiRoadmap.prepOverview || aiRoadmap.overview || "");
  const tipText = String(aiRoadmap.cheaperFasterHack || aiRoadmap.tip || "");
  const weeklySteps = Array.isArray(aiRoadmap.weeklySteps)
    ? aiRoadmap.weeklySteps.map((s) => String(s)).filter(Boolean)
    : milestones.flatMap((m) => m.tasks.map((t) => `${m.phase}: ${t.title}`));
  const recommendedResources = Array.isArray(aiRoadmap.recommendedResources)
    ? aiRoadmap.recommendedResources.map((r) => String(r)).filter(Boolean).slice(0, 4)
    : [];

  return {
    overview: overviewText,
    prepOverview: overviewText,
    prerequisitesIntro: String(aiRoadmap.prerequisitesIntro || ""),
    prerequisites: Array.isArray(aiRoadmap.prerequisites) ? aiRoadmap.prerequisites : [],
    milestones,
    steps: weeklySteps,
    weeklySteps,
    tip: tipText,
    cheaperFasterHack: tipText,
    recommendedResources,
    aiModel: aiRoadmap._model || "server-api",
    linkTo,
    linkLabel,
  };
}

function getRelevantOpportunities(goal, opportunities) {
  if (!goal || !Array.isArray(opportunities) || opportunities.length === 0) return [];
  const goalText = [
    goal.title,
    goal.category,
    goal.currentContext,
    goal.prepOverview,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const words = new Set(
    goalText
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3),
  );

  const scored = opportunities
    .map((opp) => {
      let score = 0;
      const tags = Array.isArray(opp.tags) ? opp.tags.map((t) => String(t).toLowerCase()) : [];
      for (const tag of tags) {
        if (words.has(tag) || goalText.includes(tag)) score += 3;
      }
      const cat = String(opp.category || opp.type || "").toLowerCase();
      if (cat && goalText.includes(cat)) score += 3;
      if (goal.category === "Financial" && (opp.type === "investment" || opp.type === "financial" || cat.includes("invest") || cat.includes("financ"))) {
        score += 4;
      }
      if ((goal.category === "Learning" || goal.category === "Career") && (opp.type === "scholarship" || cat.includes("scholar"))) {
        score += 2;
      }
      const titleWords = String(opp.title || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
      for (const tw of titleWords) {
        if (words.has(tw)) score += 2;
      }
      return { opp, score };
    })
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.opp);

  return scored;
}

export default function GoalsPage() {
  const { user, profile, saveProfile, showToast } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState("All");
  const [showCompleted, setShowCompleted] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Learning");
  const [skillLevel, setSkillLevel] = useState("Beginner");
  const [currentContext, setCurrentContext] = useState("");
  const [deadline, setDeadline] = useState("");
  const [saving, setSaving] = useState(false);
  const [completingGoal, setCompletingGoal] = useState(null);
  const [confirmDeleteGoal, setConfirmDeleteGoal] = useState(null);
  const [progressDrafts, setProgressDrafts] = useState({});
  const [expandedGoalIds, setExpandedGoalIds] = useState({});
  const [expandedPhaseIds, setExpandedPhaseIds] = useState({});
  const [opportunities, setOpportunities] = useState([]);

  useEffect(() => {
    let active = true;
    getDocs(collection(db, "opportunities"))
      .then((snap) => {
        if (!active) return;
        setOpportunities(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setLoadError("");
    (async () => {
      try {
        const q = query(collection(db, "users", user.uid, "goals"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        if (!active) return;
        setGoals(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
        if (active) setLoadError("Could not load your goals. Please try refreshing.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const syncGoalsToPeer = (nextGoals) => {
    if (profile?.communityDiscoverable && user) {
      void syncPeerProfile(user.uid, profile, {
        publicGoals: nextGoals.slice(0, 20).map((g) => ({
          title: g.title,
          category: g.category || "General",
          progress: g.progress || 0,
        })),
      });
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
      const dualRoadmap = await requestGoalRoadmap({
        title: t,
        category,
        skillLevel,
        currentContext,
        deadline,
        stage: profile?.stage || "student",
        existingSkills: profile?.skills || [],
      });
      if (!dualRoadmap) {
        throw new Error("The grounded roadmap API is unavailable. Configure server authentication and try again.");
      }
      const plan = roadmapToPlan(dualRoadmap, category);

      const item = {
        title: t,
        category,
        skillLevel,
        currentContext: currentContext.trim(),
        deadline: deadline || "",
        progress: 0,
        overview: plan.overview,
        prepOverview: plan.prepOverview || plan.overview,
        prerequisitesIntro: plan.prerequisitesIntro,
        prerequisites: plan.prerequisites,
        milestones: plan.milestones,
        steps: plan.steps,
        weeklySteps: plan.weeklySteps || plan.steps || [],
        tip: plan.tip,
        cheaperFasterHack: plan.cheaperFasterHack || plan.tip,
        recommendedResources: plan.recommendedResources || [],
        aiModel: plan.aiModel || "fallback",
        linkTo: plan.linkTo,
        linkLabel: plan.linkLabel,
        ...(dualRoadmap ? { roadmap: dualRoadmap } : {}),
        createdAt: new Date().toISOString(),
      };
      const ref = await addDoc(collection(db, "users", user.uid, "goals"), item);
      const nextGoals = [{ id: ref.id, ...item }, ...goals];
      setGoals(nextGoals);
      syncGoalsToPeer(nextGoals);

      // Auto-sync Learning goals & milestones to Learn → Syllabus
      if (category === "Learning") {
        const syllabusItems = [
          t,
          ...(plan.milestones || []).slice(0, 3).map((m) => (typeof m === "string" ? m : m.title)),
        ].filter(Boolean);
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

      setTitle("");
      setCurrentContext("");
      setDeadline("");
      setShowCompleted(false);
      showToast("Goal created with personalised prerequisites & milestones!");
    } catch (err) {
      console.error(err);
      showToast(err?.message || "Could not create goal.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTask = async (goal, milestoneId, taskId) => {
    if (!user || !Array.isArray(goal.milestones)) return;
    let xpDelta = 0;
    const nextMilestones = goal.milestones.map((m) => {
      if (m.id !== milestoneId) return m;
      const tasks = (m.tasks || []).map((task) => {
        if (task.id !== taskId) return task;
        if (!task.done) xpDelta = 15;
        return { ...task, done: !task.done };
      });
      const allDone = tasks.length > 0 && tasks.every((t) => t.done);
      return { ...m, tasks, done: allDone };
    });

    const allTasks = nextMilestones.flatMap((m) => m.tasks || []);
    const doneTasks = allTasks.filter((t) => t.done).length;
    const nextProgress = allTasks.length
      ? Math.round((doneTasks / allTasks.length) * 100)
      : goal.progress || 0;

    try {
      await updateDoc(doc(db, "users", user.uid, "goals", goal.id), {
        milestones: nextMilestones,
        progress: nextProgress,
      });
      const nextGoals = goals.map((g) =>
        g.id === goal.id ? { ...g, milestones: nextMilestones, progress: nextProgress } : g
      );
      setGoals(nextGoals);
      syncGoalsToPeer(nextGoals);
      if (xpDelta > 0) {
        await saveProfile({ xp: (profile?.xp || 0) + xpDelta }).catch(() => {});
        showToast(
          nextProgress === 100 ? "Goal completed! +15 XP" : `Task completed! +${xpDelta} XP`
        );
      }
    } catch {
      showToast("Could not update task progress.", "error");
    }
  };

  const handleSetProgress = async (goal, rawProgress) => {
    if (!user) return;
    const next = Math.max(0, Math.min(100, Number(rawProgress)));
    if (next >= 100) {
      setCompletingGoal({ ...goal, progress: 99 });
      return;
    }
    try {
      await updateDoc(doc(db, "users", user.uid, "goals", goal.id), { progress: next });
      const nextGoals = goals.map((g) => (g.id === goal.id ? { ...g, progress: next } : g));
      setGoals(nextGoals);
      void monitorGoalProgress({ ...goal, progress: next }).then((monitor) => {
        if (monitor) {
          setGoals((current) =>
            current.map((g) => (g.id === goal.id ? { ...g, aiMonitor: monitor } : g))
          );
        }
      });
      syncGoalsToPeer(nextGoals);
      setProgressDrafts((prev) => ({ ...prev, [goal.id]: next }));
      showToast("Progress updated.");
    } catch {
      showToast("Could not update progress.", "error");
    }
  };

  const handleSelectGoalPath = async (goal, path) => {
    if (!user || goal.selectedPathId === path.id) return;
    try {
      const learningSteps = (path.steps || []).filter(
        (step) =>
          step.requiresLearning === true ||
          (typeof step.requiresLearning !== "boolean" && path.requiresLearning === true)
      );
      const syllabusTopicIds = [];
      for (const step of learningSteps) {
        const ref = await addDoc(collection(db, "users", user.uid, "syllabus"), {
          title: step.title,
          description: step.description || "",
          status: "Not Started",
          minutes: Math.max(15, Math.min(120, Number(step.estimatedDays || 1) * 10)),
          source: "goal-roadmap",
          sourceGoalId: goal.id,
          sourcePathId: path.id,
          createdAt: new Date().toISOString(),
        });
        syllabusTopicIds.push(ref.id);
      }
      await updateDoc(doc(db, "users", user.uid, "goals", goal.id), {
        selectedPathId: path.id,
        selectedPathTitle: path.title,
        syllabusTopicIds,
        ...(goal.roadmap ? roadmapToPlan({ ...goal.roadmap, paths: [path] }, goal.category) : {}),
      });
      const selectedPlan = goal.roadmap ? roadmapToPlan({ ...goal.roadmap, paths: [path] }, goal.category) : null;
      setGoals((current) =>
        current.map((item) =>
          item.id === goal.id
            ? { ...item, ...(selectedPlan || {}), selectedPathId: path.id, selectedPathTitle: path.title, syllabusTopicIds }
            : item
        )
      );
      showToast(
        learningSteps.length
          ? "Path selected and learning steps added to Syllabus."
          : "Path selected."
      );
    } catch (err) {
      console.error("Failed to select roadmap path:", err);
      showToast("Could not select that path.", "error");
    }
  };

  const handleVerifiedCompletion = async (result) => {
    if (!completingGoal) return;
    const nextGoals = goals.map((g) =>
      g.id === completingGoal.id ? { ...g, ...result } : g
    );
    setGoals(nextGoals);
    setCompletingGoal(null);
    await saveProfile({ xp: (profile?.xp || 0) + 25 }).catch(() => {});
    syncGoalsToPeer(nextGoals);
    showToast("Goal verified and completed! +25 XP");
  };

  const handleDelete = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "goals", id));
      const nextGoals = goals.filter((g) => g.id !== id);
      setGoals(nextGoals);
      syncGoalsToPeer(nextGoals);
      showToast("Goal removed.");
    } catch {
      showToast("Could not remove goal.", "error");
    }
  };

  const visibleGoals = goals.filter((g) => {
    const isCompleted = (g.progress || 0) >= 100;
    if (showCompleted ? !isCompleted : isCompleted) return false;
    if (filter !== "All" && g.category !== filter) return false;
    return true;
  });

  const completedCount = goals.filter((g) => (g.progress || 0) >= 100).length;

  return (
    <>
      <AppShell
        active="goals"
        headerTitle="Goals"
        headerSubtitle="Personalised, prerequisite-ordered roadmaps with concrete milestones"
        headerRight={null}
      >
        {/* Create Goal */}
        <section className="cm-card cm-shadow-1 p-2xl">
          <h2 className="font-headline text-headline-md font-bold cm-text mb-md">Create a goal</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-6 gap-md items-end">
            <div className="md:col-span-3">
              <label className="cm-label" htmlFor="goals-title">
                Goal name
              </label>
              <input
                id="goals-title"
                type="text"
                className="cm-input"
                maxLength={120}
                placeholder="e.g. Learn Arrays in Programming, or Save ₹1,00,000 emergency fund"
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
              <label className="cm-label" htmlFor="goals-level">
                Your skill level
              </label>
              <select
                id="goals-level"
                className="cm-input"
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value)}
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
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
            <div className="md:col-span-4">
              <label className="cm-label" htmlFor="goals-context">
                What do you already know? (optional)
              </label>
              <input
                id="goals-context"
                type="text"
                className="cm-input"
                maxLength={200}
                placeholder="e.g. Complete beginner, or I know basic variables and loops in Python"
                value={currentContext}
                onChange={(e) => setCurrentContext(e.target.value)}
              />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button type="submit" disabled={saving} className="cm-btn cm-btn-primary w-full">
                {saving ? "Building roadmap…" : "Build personalised roadmap"}
              </button>
            </div>
          </form>
        </section>

        {/* Category & Status Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-md">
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
          <button
            type="button"
            onClick={() => setShowCompleted((p) => !p)}
            className={`cm-pill cursor-pointer ${
              showCompleted ? "cm-primary-soft cm-on-primary-soft border-[color:var(--primary)]" : ""
            }`}
          >
            <span className="font-label text-label-md">
              {showCompleted ? "Viewing Completed" : `Completed (${completedCount})`}
            </span>
          </button>
        </div>

        {/* Goals List */}
        {loading ? (
          <div className="cm-card p-2xl">
            <p className="font-body text-body-md cm-muted">Loading goals…</p>
          </div>
        ) : loadError ? (
          <div className="cm-card p-2xl">
            <p className="font-body text-body-md cm-danger-ink">{loadError}</p>
          </div>
        ) : visibleGoals.length === 0 ? (
          <div className="cm-card p-3xl text-center">
            <p className="font-body text-body-lg cm-muted">
              {showCompleted
                ? "No completed goals yet."
                : "No active goals here yet. Create one above to generate a personalised roadmap."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-xl">
            {visibleGoals.map((g) => {
              const fallbackPlan = !Array.isArray(g.milestones)
                ? buildLocalGoalRoadmap({
                    title: g.title,
                    category: g.category || "Learning",
                    skillLevel: g.skillLevel || "Beginner",
                    existingSkills: profile?.skills || [],
                  })
                : null;
              const milestones = Array.isArray(g.milestones) ? g.milestones : fallbackPlan.milestones;
              const prerequisites = Array.isArray(g.prerequisites)
                ? g.prerequisites
                : fallbackPlan?.prerequisites || [];
              const prerequisitesIntro = g.prerequisitesIntro || fallbackPlan?.prerequisitesIntro || "";
              const overview = g.overview || fallbackPlan?.overview || "";
              const tip = g.tip || fallbackPlan?.tip || "";
              const linkTo = g.linkTo || fallbackPlan?.linkTo || "/app/learn";
              const linkLabel = g.linkLabel || fallbackPlan?.linkLabel || "Open Learn";

              const isExpanded = Boolean(expandedGoalIds[g.id]);

              return (
                <article key={g.id} className="cm-card cm-shadow-1 p-xl flex flex-col gap-md">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedGoalIds((prev) => ({ ...prev, [g.id]: !prev[g.id] }))
                    }
                    aria-expanded={isExpanded}
                    className="w-full text-left flex flex-wrap items-start justify-between gap-md cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-xs mb-xs">
                        <span className="cm-pill font-label text-label-sm">{g.category}</span>
                        <span className="cm-pill font-label text-label-sm">
                          {g.skillLevel || "Beginner"}
                        </span>
                        <span className="cm-pill font-label text-label-sm">
                          {g.isPublic === false ? "Private" : "Public"}
                        </span>
                        {g.deadline && (
                          <span className="font-body text-label-sm cm-muted">
                            Target: {g.deadline}
                          </span>
                        )}
                      </div>
                      <h3 className="font-headline text-headline-md font-bold cm-text">{g.title}</h3>
                    </div>
                    <div className="flex items-center gap-sm shrink-0">
                      <span className="font-mono text-headline-sm font-bold cm-ink cm-num">
                        {g.progress || 0}%
                      </span>
                      <span className="material-symbols-outlined cm-muted" aria-hidden="true">
                        {isExpanded ? "expand_less" : "expand_more"}
                      </span>
                    </div>
                  </button>

                  <div className="w-full h-2.5 rounded-full cm-surface-2 overflow-hidden">
                    <div
                      className="h-full rounded-full cm-primary transition-all duration-300"
                      style={{ width: `${g.progress || 0}%` }}
                    />
                  </div>

                  {isExpanded && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-sm pb-md border-b cm-border">
                        <div className="flex flex-wrap items-center gap-sm">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!user) return;
                              const nextPublic = g.isPublic === false;
                              setGoals((prev) =>
                                prev.map((item) => (item.id === g.id ? { ...item, isPublic: nextPublic } : item)),
                              );
                              try {
                                await updateDoc(doc(db, "users", user.uid, "goals", g.id), {
                                  isPublic: nextPublic,
                                  updatedAt: new Date().toISOString(),
                                });
                                showToast?.(nextPublic ? "Goal is now public on your profile." : "Goal set to private.");
                              } catch {
                                showToast?.("Could not update goal visibility.", "error");
                              }
                            }}
                            className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-md font-label text-label-md"
                          >
                            {g.isPublic === false ? "Make Public" : "Make Private"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCompletingGoal({ ...g, progress: 99 })}
                            className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-md font-label text-label-md"
                          >
                            Submit completion proof
                          </button>
                          <Link to={linkTo} className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-md font-label text-label-md">
                            {linkLabel}
                          </Link>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteGoal(g)}
                          className="cm-btn !min-h-[40px] !py-xs !px-lg font-label text-label-md border-2 border-[var(--danger)] text-[var(--danger)] hover:bg-[var(--danger)]/10"
                        >
                          Remove
                        </button>
                      </div>
                      {overview && (
                        <p className="font-body text-body-md cm-muted">{overview}</p>
                      )}

                  {/* Prerequisites & Why They Matter */}
                  {prerequisites.length > 0 && (
                    <div className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-sm">
                      <p className="font-label text-label-md cm-text">
                        Prerequisites &amp; why they come first
                      </p>
                      {prerequisitesIntro && (
                        <p className="font-body text-body-md cm-muted">{prerequisitesIntro}</p>
                      )}
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-sm mt-xs">
                        {prerequisites.map((pre, idx) => (
                          <li
                            key={`${pre.concept}-${idx}`}
                            className="p-md rounded-sm cm-surface border cm-border flex flex-col gap-xs"
                          >
                            <div className="flex items-center justify-between gap-sm">
                              <span className="font-label text-label-md cm-text">{pre.concept}</span>
                              <span
                                className={`font-label text-label-sm ${
                                  pre.alreadyCovered ? "cm-success-ink" : "cm-warning-ink"
                                }`}
                              >
                                {pre.alreadyCovered ? "Covered" : "Needed first"}
                              </span>
                            </div>
                            <p className="font-body text-body-sm cm-muted">{pre.whyNeeded}</p>
                            {pre.resourceUrl && (
                              <a
                                href={pre.resourceUrl}
                                target={pre.resourceUrl.startsWith("/") ? undefined : "_blank"}
                                rel={pre.resourceUrl.startsWith("/") ? undefined : "noreferrer"}
                                className="font-label text-label-sm cm-ink hover:underline self-start"
                              >
                                {pre.resourceTitle || "Open resource"} →
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Logical Milestones & Concrete Tasks (hidden until a path is chosen when multiple paths exist) */}
                  {!(g.roadmap?.paths?.length > 1 && !g.selectedPathId) && (
                    <div className="flex flex-col gap-md">
                    <p className="font-label text-label-md cm-text">
                      Actionable Roadmap ({milestones.length} phases)
                    </p>
                    {milestones.map((m) => {
                      const phaseKey = `${g.id}:${m.id}`;
                      const isPhaseOpen = Boolean(expandedPhaseIds[phaseKey]);
                      return (
                      <div
                        key={m.id}
                        className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-sm"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPhaseIds((prev) => ({ ...prev, [phaseKey]: !prev[phaseKey] }))
                          }
                          aria-expanded={isPhaseOpen}
                          className="w-full text-left flex flex-wrap items-center justify-between gap-sm cursor-pointer"
                        >
                          <div>
                            <span className="font-label text-label-sm cm-ink">{m.phase}</span>
                            <h4 className="font-headline text-headline-sm font-bold cm-text">
                              {m.title}
                            </h4>
                          </div>
                          <div className="flex items-center gap-xs shrink-0">
                            {m.done && (
                              <span className="cm-pill font-label text-label-sm cm-success-ink">
                                Phase complete
                              </span>
                            )}
                            <span className="material-symbols-outlined cm-muted" aria-hidden="true">
                              {isPhaseOpen ? "expand_less" : "expand_more"}
                            </span>
                          </div>
                        </button>
                        {isPhaseOpen && (
                          <>
                        {m.whyThisOrder && (
                          <p className="font-body text-body-sm cm-muted">{m.whyThisOrder}</p>
                        )}

                        <ul className="flex flex-col gap-sm mt-xs">
                          {(m.tasks || []).map((task) => (
                            <li
                              key={task.id}
                              className="p-md rounded-sm cm-surface border cm-border flex items-start gap-sm"
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(task.done)}
                                onChange={() => void handleToggleTask(g, m.id, task.id)}
                                disabled={!Array.isArray(g.milestones)}
                                className="mt-1 w-4 h-4 accent-cm-primary cursor-pointer"
                                aria-label={task.title}
                              />
                              <div className="min-w-0 flex-1 flex flex-col gap-xs">
                                <span
                                  className={`font-label text-label-md ${
                                    task.done ? "line-through cm-muted" : "cm-text"
                                  }`}
                                >
                                  {task.title}
                                </span>
                                {task.exercise && (
                                  <p className="font-body text-body-sm cm-muted">
                                    <strong>Exercise:</strong> {task.exercise}
                                  </p>
                                )}
                                {task.resourceUrl && (
                                  <a
                                    href={task.resourceUrl}
                                    target={task.resourceUrl.startsWith("/") ? undefined : "_blank"}
                                    rel={task.resourceUrl.startsWith("/") ? undefined : "noreferrer"}
                                    className="font-label text-label-sm cm-ink hover:underline self-start"
                                  >
                                    {task.resourceTitle || "Resource"} →
                                  </a>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>

                        {m.measurableOutcome && (
                          <p className="font-body text-body-sm cm-text pt-xs border-t cm-border">
                            <strong>Measurable milestone:</strong> {m.measurableOutcome}
                          </p>
                        )}
                          </>
                        )}
                      </div>
                      );
                    })}
                    </div>
                  )}

                  <GoalRoadmap
                    roadmap={g.roadmap}
                    goal={g}
                    onSelectPath={(path) => handleSelectGoalPath(g, path)}
                    onStepValidated={async (_step, validation) => {
                      const delta = Math.max(0, Number(validation?.suggestedProgress) || 0);
                      if (!delta || !user) return;
                      const nextProgress = Math.min(100, (Number(g.progress) || 0) + delta);
                      setGoals((prev) =>
                        prev.map((item) => (item.id === g.id ? { ...item, progress: nextProgress } : item)),
                      );
                      try {
                        await updateDoc(doc(db, "users", user.uid, "goals", g.id), {
                          progress: nextProgress,
                          updatedAt: new Date().toISOString(),
                        });
                        showToast?.(`Step validated! +${delta}% progress added.`);
                      } catch {
                        // non-blocking
                      }
                    }}
                  />
                  <GoalRecommendations monitor={g.aiMonitor} />

                  {(() => {
                    const relevantOpps = getRelevantOpportunities(g, opportunities);
                    if (relevantOpps.length === 0) return null;
                    return (
                      <div className="p-md rounded-sm cm-surface-2 border cm-border flex flex-col gap-sm">
                        <div className="flex items-center justify-between gap-sm">
                          <p className="font-label text-label-sm cm-text">
                            Recommended Opportunities for This Goal
                          </p>
                          <Link
                            to="/opportunities"
                            className="font-label text-label-sm underline cm-muted hover:cm-text"
                          >
                            View all
                          </Link>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                          {relevantOpps.map((opp) => (
                            <div
                              key={opp.id}
                              className="p-sm rounded-sm cm-surface border cm-border flex flex-col gap-xs"
                            >
                              <div className="flex items-center justify-between gap-xs">
                                <span className="cm-pill font-label text-label-xs cm-text">
                                  {opp.category || opp.type || "Opportunity"}
                                </span>
                                {opp.amount && (
                                  <span className="font-label text-label-xs cm-muted">
                                    {opp.amount}
                                  </span>
                                )}
                              </div>
                              <p className="font-body text-body-sm font-medium cm-text">
                                {opp.title}
                              </p>
                              {opp.provider && (
                                <p className="font-body text-body-xs cm-muted">
                                  {opp.provider}
                                  {opp.deadline ? ` · Deadline: ${opp.deadline}` : ""}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {tip && (
                    <div className="p-md rounded-sm cm-surface-2 border cm-border font-body text-body-md cm-muted">
                      <strong className="cm-text">Cheaper / Faster Way:</strong> {tip}
                    </div>
                  )}

                  {Array.isArray(g.recommendedResources) && g.recommendedResources.length > 0 && (
                    <div className="flex flex-col gap-xs">
                      <p className="font-label text-label-sm cm-text">Recommended Resources</p>
                      <div className="flex flex-wrap gap-xs">
                        {g.recommendedResources.map((res, idx) => (
                          <span key={idx} className="cm-pill font-label text-label-sm cm-text">
                            {res}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-auto pt-md border-t cm-border">
                    <p className="font-body text-body-sm cm-muted">
                      Progress ({g.progress || 0}%) is monitored by AI as you validate steps.
                    </p>
                  </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </AppShell>
      {completingGoal && (
        <GoalCompletionModal
          goal={completingGoal}
          onClose={() => setCompletingGoal(null)}
          onVerified={handleVerifiedCompletion}
        />
      )}
      {confirmDeleteGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-md">
          <div className="cm-card cm-shadow-2 max-w-md w-full p-xl flex flex-col gap-md">
            <h3 className="font-headline text-headline-sm font-bold cm-text">
              Remove Goal?
            </h3>
            <p className="font-body text-body-md cm-muted">
              Removing <strong className="cm-text">{confirmDeleteGoal.title}</strong> will permanently
              remove its progress ({confirmDeleteGoal.progress || 0}%), and recreating it will mean
              you need to reverify your progress.
            </p>
            <div className="flex flex-wrap justify-end gap-sm pt-sm">
              <button
                type="button"
                onClick={() => setConfirmDeleteGoal(null)}
                className="cm-btn cm-btn-secondary !min-h-[40px] !px-md"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = confirmDeleteGoal.id;
                  setConfirmDeleteGoal(null);
                  void handleDelete(id);
                }}
                className="cm-btn !min-h-[40px] !px-lg border-2 border-[var(--danger)] text-[var(--danger)] hover:bg-[var(--danger)]/10 font-label text-label-md"
              >
                Remove Goal
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
