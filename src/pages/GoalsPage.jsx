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
import { validateGoalStep } from "../services/goals/goalStepValidation";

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

const GENERATION_STAGES = [
  "Analyzing deadline & syllabus pillars…",
  "Building prerequisite-ordered milestones…",
  "Crafting weekly checklist & curated resources…",
  "Checking common pitfalls & finalizing blueprint…",
];

async function detectGoalPathways({ title, category, deadline, stage, skillLevel, currentContext }) {
  const timeline = computeTimelineText(deadline);
  const contextText = currentContext?.trim() ? currentContext.trim() : "None";
  const prompt = `Evaluate if this user goal has 2 or more meaningfully distinct strategies, tracks, or entry routes in an Indian context.
Goal: "${title}" | Category: "${category}" | Life Stage: "${stage || "student"}" | Skill Level: "${skillLevel || "Beginner"}" | Context: "${contextText}" | Timeline: ${timeline}

Rules:
- Set needsClarification=true ONLY when the goal is broad/ambiguous and has fundamentally different strategic tracks, instruments, or credentials in India (e.g. "Become an Engineer", "Get Fit", "Learn Coding", "Start Investing", "Prepare for Civil Services", "Learn full-stack development").
- Set needsClarification=false when the goal names a specific single activity, daily habit/challenge, exact exam+subject, or exact financial product (e.g. "Score 90% in CBSE Class 12 Maths", "Save ₹10,000/month in a Recurring Deposit", "Complete 30 days of Surya Namaskar"). Do NOT invent artificial location/app choices like "Studio vs App vs Solo" for a specific single habit.
- When needsClarification=true, provide 3-4 genuinely distinct, realistic options tailored to this exact goal in India.
- When needsClarification=false, return options: [].

Return ONLY valid JSON (no markdown):
{
  "detectedCategory": "Career" | "Skill" | "Academic" | "Financial",
  "trackCheck": "1 short phrase explaining whether the goal is already single-track or multi-track",
  "needsClarification": true or false,
  "question": "Concise 1-sentence question asking which route fits their background and timeline best (empty string if false).",
  "options": [
    {
      "id": "opt-1",
      "title": "Clear short route name",
      "subtitle": "1-line comparison of timeline, prerequisites, and best fit."
    }
  ]
}`;

  try {
    const res = await generateGeminiJson(prompt, {
      temperature: 0.2,
      maxOutputTokens: 700,
      timeoutMs: 8000,
    });
    if (res && typeof res.needsClarification === "boolean") {
      const validCategories = ["Career", "Skill", "Academic", "Financial"];
      const detectedCategory = validCategories.includes(res.detectedCategory) ? res.detectedCategory : category;
      const options = Array.isArray(res.options)
        ? res.options
            .map((opt, idx) => ({
              id: String(opt?.id || `opt-${idx + 1}`),
              title: String(opt?.title || "").trim(),
              subtitle: String(opt?.subtitle || "").trim(),
            }))
            .filter((opt) => opt.title)
            .slice(0, 4)
        : [];
      if (!res.needsClarification || options.length < 2) {
        return { detectedCategory, needsClarification: false, question: "", options: [] };
      }
      return {
        detectedCategory,
        needsClarification: true,
        question: String(res.question || "Which pathway fits your background and timeline best?").trim(),
        options,
      };
    }

    // Fallback to server-side /api/goal-ai?action=pathways when client VITE_GEMINI_API_KEY is missing or unavailable
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const apiRes = await fetch("/api/goal-ai?action=pathways", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await apiAuthHeaders()) },
        signal: controller.signal,
        body: JSON.stringify({ title, category, deadline, stage, skillLevel, currentContext }),
      });
      if (apiRes.ok) {
        const data = await apiRes.json();
        const apiOptions = Array.isArray(data?.options)
          ? data.options
              .map((opt, idx) => ({
                id: String(opt?.id || `opt-${idx + 1}`),
                title: String(opt?.title || "").trim(),
                subtitle: String(opt?.subtitle || "").trim(),
              }))
              .filter((opt) => opt.title)
              .slice(0, 4)
          : [];
        if (data?.needsClarification && apiOptions.length >= 2) {
          return {
            needsClarification: true,
            question: String(data.question || "Which pathway fits your background and timeline best?").trim(),
            options: apiOptions,
          };
        }
      }
    } finally {
      clearTimeout(timer);
    }

    return { needsClarification: false, question: "", options: [] };
  } catch (err) {
    console.warn("[Goals] Pathway detection failed; proceeding directly to blueprint:", err);
    return { needsClarification: false, question: "", options: [] };
  }
}

async function requestClientGeminiRoadmap({
  title,
  category,
  skillLevel,
  currentContext,
  deadline,
  stage,
  existingSkills,
  selectedPathway,
}) {
  const timeline = computeTimelineText(deadline);
  const skillsText = Array.isArray(existingSkills) && existingSkills.length ? existingSkills.join(", ") : "None";
  const contextText = currentContext?.trim() ? currentContext.trim() : "None";
  const pathwayLine = selectedPathway?.title
    ? `\nLOCKED PATHWAY: "${selectedPathway.title}"${selectedPathway.subtitle ? ` — ${selectedPathway.subtitle}` : ""}. Every milestone, task, weekly step, hack, resource, and pitfall MUST be 100% locked to this chosen pathway (do NOT suggest alternative tracks).`
    : "";

  const prompt = `Expert Indian mentor. Output ONE compact, dense, zero-filler JSON execution blueprint for this EXACT goal:
Goal: "${title}" | Category: "${category}" | Stage: "${stage || "student"}" | Level: "${skillLevel || "Beginner"}" | Skills: ${skillsText} | Context: ${contextText} | Timeline: ${timeline}${pathwayLine}

Rules: NO filler words, NO generic advice ("research", "make a schedule", "practice consistently"). Name exact subjects, exam weightage, tools, APIs, financial instruments, Rupee math, PYQ counts, or deliverables fit to ${timeline}.

JSON schema (no markdown):
{
  "prepOverview": "4-5 dense sentences: prerequisites, core pillars, priorities, exact pacing for timeline.",
  "prerequisitesIntro": "1 sentence on why these foundations come first.",
  "prerequisites": [{"concept":"","whyNeeded":"","alreadyCovered":false,"resourceTitle":"","resourceUrl":"https://..."}],
  "milestones": [{"phase":"Phase 1 · Weeks 1-2","title":"Specific title","focusAreas":["area1","area2","area3"],"whyThisOrder":"1 tight sentence","measurableOutcome":"Concrete target/score/deliverable","tasks":[{"title":"Actionable task with exact topic/tool/metric","exercise":"Concrete drill with target number","resourceTitle":"","resourceUrl":"https://..."}]}],
  "weeklySteps": ["6-8 granular items with exact metrics, durations, or sub-tasks"],
  "cheaperFasterHack": "2-3 dense sentences naming specific free Indian/global platforms, OSS repos, or high-yield tactics.",
  "recommendedResources": [{"title":"Exact book/course/playlist/tool","purpose":"1-line usage note"}],
  "commonPitfalls": [{"mistake":"Goal-specific mistake","howToAvoid":"Concrete safeguard"}]
}
Exact counts: 4-5 milestones (2 tasks each), 6-8 weeklySteps, 4-5 recommendedResources, 2-3 commonPitfalls, 2 prerequisites.`;

  return generateGeminiJson(prompt, {
    temperature: 0.3,
    maxOutputTokens: 3200,
    timeoutMs: 12000,
  });
}

async function requestGoalRoadmap(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch("/api/goal-ai?action=roadmap", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await apiAuthHeaders()) },
      signal: controller.signal,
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
      console.warn("[Goals] /api/goal-ai request failed:", err?.name === "AbortError" ? "timed out after 8s" : err);
    }
    return null;
  } finally {
    clearTimeout(timer);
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
    focusAreas: Array.isArray(m.focusAreas) ? m.focusAreas.map((f) => String(f)).filter(Boolean) : [],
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
    ? aiRoadmap.recommendedResources
        .map((r) => {
          if (typeof r === "string") return { title: r, purpose: "" };
          if (r && typeof r === "object") {
            return {
              title: String(r.title || r.name || "").trim(),
              purpose: String(r.purpose || r.note || r.use || "").trim(),
            };
          }
          return null;
        })
        .filter((r) => r && r.title)
        .slice(0, 6)
    : [];
  const commonPitfalls = Array.isArray(aiRoadmap.commonPitfalls)
    ? aiRoadmap.commonPitfalls
        .map((p) => {
          if (typeof p === "string") return { mistake: p, howToAvoid: "" };
          if (p && typeof p === "object") {
            return {
              mistake: String(p.mistake || p.pitfall || "").trim(),
              howToAvoid: String(p.howToAvoid || p.avoid || p.fix || "").trim(),
            };
          }
          return null;
        })
        .filter((p) => p && p.mistake)
        .slice(0, 4)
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
    commonPitfalls,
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
  const [checkingPathways, setCheckingPathways] = useState(false);
  const [pathwayState, setPathwayState] = useState(null);
  const [customPathway, setCustomPathway] = useState("");
  const [genStageIdx, setGenStageIdx] = useState(0);
  const [completingGoal, setCompletingGoal] = useState(null);

  useEffect(() => {
    if (!saving) {
      setGenStageIdx(0);
      return undefined;
    }
    const id = setInterval(() => {
      setGenStageIdx((prev) => (prev + 1) % GENERATION_STAGES.length);
    }, 2000);
    return () => clearInterval(id);
  }, [saving]);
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

  const createGoalWithBlueprint = async (payload, selectedPathway = null) => {
    if (!user) return;
    setSaving(true);
    setPathwayState(null);
    try {
      const effectivePayload = selectedPathway?.title
        ? { ...payload, selectedPathway }
        : payload;
      const clientAiRoadmap = await requestClientGeminiRoadmap(effectivePayload);
      let plan = normalizeRoadmapResponse(clientAiRoadmap, payload.category);
      let dualRoadmap = null;

      if (!plan) {
        dualRoadmap = await requestGoalRoadmap(effectivePayload);
        plan = roadmapToPlan(dualRoadmap, payload.category);
      }

      if (!plan) {
        if (import.meta.env.DEV) {
          console.warn("[Goals] Both Gemini client & /api/goal-ai returned null; using local fallback.");
        }
        plan = buildLocalGoalRoadmap(effectivePayload);
      }

      const item = {
        title: payload.title,
        category: payload.category,
        skillLevel: payload.skillLevel,
        currentContext: (payload.currentContext || "").trim(),
        deadline: payload.deadline || "",
        ...(selectedPathway?.title
          ? {
              selectedPathway: {
                id: selectedPathway.id || "custom",
                title: selectedPathway.title,
                subtitle: selectedPathway.subtitle || "",
              },
            }
          : {}),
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
        commonPitfalls: plan.commonPitfalls || [],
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

      // Auto-expand the newly created goal so the full blueprint is immediately visible
      setExpandedGoalIds((prev) => ({ ...prev, [ref.id]: true }));
      if (plan.milestones?.[0]?.id) {
        setExpandedPhaseIds((prev) => ({ ...prev, [`${ref.id}:${plan.milestones[0].id}`]: true }));
      }

      // Auto-sync Learning goals & milestones to Learn → Syllabus
      if (payload.category === "Learning") {
        const syllabusItems = [
          payload.title,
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
      setCustomPathway("");
      setShowCompleted(false);
      showToast(
        selectedPathway?.title
          ? `Roadmap locked to "${selectedPathway.title}"!`
          : "Goal created with personalised prerequisites & milestones!"
      );
    } catch (err) {
      console.error(err);
      showToast(err?.message || "Could not create goal.", "error");
    } finally {
      setSaving(false);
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
    const payload = {
      title: t,
      category,
      skillLevel,
      currentContext,
      deadline,
      stage: profile?.stage || "student",
      existingSkills: profile?.skills || [],
    };
    setCheckingPathways(true);
    try {
      const detection = await detectGoalPathways(payload);
      if (detection.detectedCategory) {
        payload.category = detection.detectedCategory;
        setCategory(detection.detectedCategory);
      }
      if (detection.needsClarification && detection.options.length >= 2) {
        setCustomPathway("");
        setPathwayState({
          question: detection.question,
          options: detection.options,
          payload,
        });
        return;
      }
    } finally {
      setCheckingPathways(false);
    }
    await createGoalWithBlueprint(payload, null);
  };

  const handleToggleTask = async (goal, milestoneId, taskId) => {
    if (!user || !Array.isArray(goal.milestones)) return;
    const targetMilestone = goal.milestones.find((m) => m.id === milestoneId);
    const targetTask = targetMilestone?.tasks?.find((t) => t.id === taskId);
    if (!targetTask) return;

    if (!targetTask.done) {
      const validation = await validateGoalStep({
        goalTitle: goal.title,
        goalCategory: goal.category,
        pathTitle: targetMilestone.title,
        step: { title: targetTask.title, description: targetTask.exercise || targetMilestone.whyThisOrder || "" },
      });
      if (validation?.verdict === "incorrect") {
        showToast(validation.correction || validation.rationale || "Step could not be validated.", "error");
        return;
      }
    }

    let xpDelta = 0;
    const nextMilestones = goal.milestones.map((m) => {
      if (m.id !== milestoneId) return m;
      const tasks = (m.tasks || []).map((task) => {
        if (task.id !== taskId) return task;
        if (!task.done && !task.xpAwarded) xpDelta = 15;
        return { ...task, done: !task.done, xpAwarded: Boolean(task.xpAwarded || !task.done) };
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
    if (result.mode === "progress") {
      await saveProfile({ xp: (profile?.xp || 0) + 10 }).catch(() => {});
      syncGoalsToPeer(nextGoals);
      showToast(`Progress verified at ${result.progress}%! +10 XP`);
    } else {
      await saveProfile({ xp: (profile?.xp || 0) + 25 }).catch(() => {});
      syncGoalsToPeer(nextGoals);
      showToast("Goal verified and completed! +25 XP");
    }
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
          <div className="flex flex-wrap items-center justify-between gap-sm mb-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">
              {pathwayState ? "Choose your pathway" : "Create a goal"}
            </h2>
            {pathwayState && (
              <button
                type="button"
                onClick={() => {
                  setPathwayState(null);
                  setCustomPathway("");
                }}
                disabled={saving}
                className="cm-btn cm-btn-secondary !min-h-[36px] !py-xs !px-md font-label text-label-sm"
              >
                ← Back to edit goal
              </button>
            )}
          </div>

          {pathwayState ? (
            <div className="flex flex-col gap-lg">
              <div className="flex flex-wrap items-center gap-xs">
                <span className="cm-pill font-label text-label-sm cm-text">
                  {pathwayState.payload.title}
                </span>
                <span className="cm-pill font-label text-label-xs cm-muted">
                  {pathwayState.payload.category}
                </span>
                <span className="cm-pill font-label text-label-xs cm-muted">
                  {pathwayState.payload.skillLevel}
                </span>
                {pathwayState.payload.deadline && (
                  <span className="cm-pill font-label text-label-xs cm-muted">
                    Target: {pathwayState.payload.deadline}
                  </span>
                )}
              </div>

              <p className="font-body text-body-md cm-text font-medium">
                {pathwayState.question}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                {pathwayState.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={saving}
                    onClick={() => void createGoalWithBlueprint(pathwayState.payload, opt)}
                    className="text-left p-lg rounded-sm cm-surface-2 border cm-border hover:border-[color:var(--primary)] hover:cm-primary-soft transition-colors flex flex-col gap-xs cursor-pointer"
                  >
                    <span className="font-headline text-headline-sm font-bold cm-text">
                      {opt.title}
                    </span>
                    <span className="font-body text-body-sm cm-muted leading-relaxed">
                      {opt.subtitle}
                    </span>
                  </button>
                ))}
              </div>

              <div className="pt-md border-t cm-border flex flex-col gap-xs">
                <label className="cm-label" htmlFor="goals-custom-pathway">
                  Custom / Other Path
                </label>
                <div className="flex flex-col sm:flex-row gap-sm">
                  <input
                    id="goals-custom-pathway"
                    type="text"
                    className="cm-input flex-1"
                    maxLength={140}
                    placeholder="e.g. Weekend self-study while working full-time"
                    value={customPathway}
                    onChange={(e) => setCustomPathway(e.target.value)}
                  />
                  <button
                    type="button"
                    disabled={saving || !customPathway.trim()}
                    onClick={() =>
                      void createGoalWithBlueprint(pathwayState.payload, {
                        id: "custom",
                        title: customPathway.trim(),
                        subtitle: "Custom user-specified approach",
                      })
                    }
                    className="cm-btn cm-btn-primary shrink-0"
                  >
                    Use custom path
                  </button>
                </div>
              </div>
            </div>
          ) : (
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
              <button
                type="submit"
                disabled={checkingPathways || saving}
                className="cm-btn cm-btn-primary w-full"
              >
                {checkingPathways
                  ? "Checking best pathways…"
                  : saving
                  ? "Building roadmap…"
                  : "Build personalised roadmap"}
              </button>
            </div>
            {(checkingPathways || saving) && (
              <div
                className="md:col-span-6 p-md rounded-sm cm-surface-2 border cm-border flex items-center gap-sm"
                role="status"
                aria-live="polite"
              >
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full cm-primary animate-pulse shrink-0"
                  aria-hidden="true"
                />
                <span className="font-body text-body-sm cm-text">
                  {checkingPathways
                    ? "Evaluating distinct pathways for your goal & life stage…"
                    : GENERATION_STAGES[genStageIdx]}
                </span>
              </div>
            )}
          </form>
          )}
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
                        {g.selectedPathway?.title && (
                          <span className="cm-pill cm-primary-soft cm-on-primary-soft font-label text-label-sm">
                            Path: {g.selectedPathway.title}
                          </span>
                        )}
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
                          {(g.progress || 0) < 100 && (
                            <button
                              type="button"
                              onClick={() => setCompletingGoal({ ...g, _proofMode: "progress" })}
                              className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-md font-label text-label-md"
                            >
                              Verify progress with AI
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setCompletingGoal({ ...g, progress: 99, _proofMode: "complete" })}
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
                        <div className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-xs">
                          <p className="font-label text-label-sm cm-ink uppercase tracking-wide">
                            Strategic Blueprint Overview
                          </p>
                          <p className="font-body text-body-md cm-text leading-relaxed whitespace-pre-line">
                            {overview}
                          </p>
                        </div>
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
                          <p className="font-body text-body-sm cm-muted leading-relaxed">{m.whyThisOrder}</p>
                        )}
                        {Array.isArray(m.focusAreas) && m.focusAreas.length > 0 && (
                          <div className="flex flex-wrap gap-xs">
                            {m.focusAreas.map((area, aIdx) => (
                              <span key={aIdx} className="cm-pill font-label text-label-xs cm-text">
                                {area}
                              </span>
                            ))}
                          </div>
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

                  {Array.isArray(g.weeklySteps) && g.weeklySteps.length > 0 && (
                    <div className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-sm">
                      <p className="font-label text-label-md cm-text">
                        Granular Weekly Action Checklist ({g.weeklySteps.length} actions)
                      </p>
                      <ul className="flex flex-col gap-xs">
                        {g.weeklySteps.map((step, idx) => (
                          <li key={idx} className="font-body text-body-sm cm-text flex items-start gap-sm leading-relaxed">
                            <span className="font-mono text-label-xs cm-ink mt-0.5 shrink-0">{idx + 1}.</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {tip && (
                    <div className="p-lg rounded-sm cm-surface-2 border cm-border font-body text-body-md cm-text leading-relaxed">
                      <p className="font-label text-label-sm cm-ink uppercase tracking-wide mb-xs">
                        Cheaper / Faster Insider Shortcut
                      </p>
                      <p className="whitespace-pre-line">{tip}</p>
                    </div>
                  )}

                  {Array.isArray(g.recommendedResources) && g.recommendedResources.length > 0 && (
                    <div className="p-lg rounded-sm cm-surface-2 border cm-border flex flex-col gap-sm">
                      <p className="font-label text-label-md cm-text">
                        Curated Recommended Resources
                      </p>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-sm">
                        {g.recommendedResources.map((res, idx) => {
                          const resTitle = typeof res === "string" ? res : res?.title || "";
                          const resPurpose = typeof res === "string" ? "" : res?.purpose || "";
                          if (!resTitle) return null;
                          return (
                            <li key={idx} className="p-md rounded-sm cm-surface border cm-border flex flex-col gap-xs">
                              <span className="font-label text-label-md cm-text leading-snug">
                                {resTitle}
                              </span>
                              {resPurpose && (
                                <p className="font-body text-body-sm cm-muted leading-relaxed">
                                  {resPurpose}
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {Array.isArray(g.commonPitfalls) && g.commonPitfalls.length > 0 && (
                    <div className="p-lg rounded-sm cm-surface-2 border border-amber-500/40 flex flex-col gap-sm">
                      <p className="font-label text-label-md cm-warning-ink">
                        Common Pitfalls &amp; How to Avoid Them
                      </p>
                      <ul className="flex flex-col gap-sm">
                        {g.commonPitfalls.map((pitfall, idx) => {
                          const mistake = typeof pitfall === "string" ? pitfall : pitfall?.mistake || "";
                          const howToAvoid = typeof pitfall === "string" ? "" : pitfall?.howToAvoid || "";
                          if (!mistake) return null;
                          return (
                            <li key={idx} className="p-md rounded-sm cm-surface border cm-border flex flex-col gap-xs">
                              <span className="font-label text-label-md cm-text leading-snug">
                                {mistake}
                              </span>
                              {howToAvoid && (
                                <p className="font-body text-body-sm cm-muted leading-relaxed">
                                  <strong className="cm-text">How to avoid:</strong> {howToAvoid}
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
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
          mode={completingGoal._proofMode || "complete"}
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
