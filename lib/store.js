/**
 * CareerMitra Persistent Client-Side Store
 * Zero-dependency reactive store backed by localStorage.
 * Starts cleanly empty ([] / 0) ready for user input or external dataset hydration.
 */
import { LIFE_STAGES, STAGE_META, SCHEMA_VERSION } from "./schemas.js";

export { LIFE_STAGES, STAGE_META };

export const STORAGE_KEY = "careermitra_store_v2";

export function createInitialState() {
  return {
    version: SCHEMA_VERSION,
    lifeStage: "Student",
    userStats: {
      xp: 0,
      streak: 0,
      lastActiveDate: null,
    },
    goals: [],
    syllabusTopics: [],
    quizHistory: [],
    weakTopics: [],
    searchHistory: [],
    feedItems: [],
    opportunities: [],
    networkPeople: [],
    transactions: [],
    budgets: [],
    bills: [],
    dashboardActivities: [],
    pinnedItems: [],
    savedItems: [],
    upvotedIds: [],
    dismissedFeedIds: [],
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      userStats: { ...base.userStats, ...(parsed.userStats || {}) },
    };
  } catch {
    return createInitialState();
  }
}

let state = loadState();
const listeners = new Set();

function persistAndNotify() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
  listeners.forEach((fn) => {
    try {
      fn(state);
    } catch (err) {
      console.error("Store listener error:", err);
    }
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      state = loadState();
      listeners.forEach((fn) => fn(state));
    }
  });
}

export function getState() {
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

export function getStageMeta(stage = state.lifeStage) {
  return STAGE_META[stage] || STAGE_META.Student;
}

export function setLifeStage(stage) {
  if (!LIFE_STAGES.includes(stage) || state.lifeStage === stage) return;
  state = { ...state, lifeStage: stage };
  persistAndNotify();
}

export function hydrateDataset(partialData = {}) {
  if (!partialData || typeof partialData !== "object") return;
  state = {
    ...state,
    ...partialData,
    userStats: {
      ...state.userStats,
      ...(partialData.userStats || {}),
    },
  };
  persistAndNotify();
}

export function awardXp(amount) {
  if (!amount || amount <= 0) return;
  state = {
    ...state,
    userStats: {
      ...state.userStats,
      xp: state.userStats.xp + amount,
    },
  };
  persistAndNotify();
}

function computeGoalProgress(items, fallback = 0) {
  if (!items || items.length === 0) return fallback;
  const doneCount = items.filter((m) => m.done).length;
  return Math.round((doneCount / items.length) * 100);
}

export function addGoal({
  title,
  category = "Learning",
  deadline = "",
  costTip = "",
  milestones = null,
  weeklySteps = null,
}) {
  const cleanTitle = (title || "").trim();
  if (!cleanTitle) return null;

  const id = `goal-${Date.now()}`;
  const stage = state.lifeStage;

  const defaultMilestones =
    milestones && milestones.length
      ? milestones.map((m, idx) => ({ id: `${id}-m${idx + 1}`, title: m.title || m, done: Boolean(m.done) }))
      : [
          { id: `${id}-m1`, title: `Map baseline & resources for ${cleanTitle}`, done: false },
          { id: `${id}-m2`, title: `Complete core execution sprint`, done: false },
          { id: `${id}-m3`, title: `Practice & validate milestone`, done: false },
          { id: `${id}-m4`, title: `Final review & completion`, done: false },
        ];

  const defaultWeekly =
    weeklySteps && weeklySteps.length
      ? weeklySteps.map((s, idx) => ({ id: `${id}-w${idx + 1}`, title: s.title || s, done: Boolean(s.done) }))
      : [
          { id: `${id}-w1`, title: `Week 1: Set up toolkit & schedule`, done: false },
          { id: `${id}-w2`, title: `Week 2: Complete first 30% action block`, done: false },
          { id: `${id}-w3`, title: `Week 3: Mid-point review & adjust pace`, done: false },
          { id: `${id}-w4`, title: `Week 4: Final sprint & self-check`, done: false },
        ];

  const linkedSection =
    category === "Learning"
      ? "Syllabus"
      : category === "Financial"
      ? "Finance"
      : category === "Career"
      ? "Opportunities"
      : "Habit";

  const newGoal = {
    id,
    title: cleanTitle,
    category,
    stage,
    deadline: deadline || new Date().toISOString().slice(0, 10),
    progress: 0,
    status: "On track",
    linkedSection,
    costTip: costTip || "Break into weekly 30-minute sprints and prioritize free primary resources.",
    archived: false,
    completedAt: null,
    checkIns: [],
    milestones: defaultMilestones,
    weeklySteps: defaultWeekly,
  };

  let nextTopics = state.syllabusTopics;
  if (category === "Learning") {
    const newTopic = {
      id: `top-${Date.now()}`,
      title: cleanTitle,
      subject: `${stage} · Goal Study Plan`,
      stage,
      status: "Not Started",
      estimatedMinutes: 60,
      spacedRepetitionDue: false,
      lastReviewedAt: null,
      linkedGoalId: id,
      analogy: `Break "${cleanTitle}" into core inputs, rules, and worked examples.`,
      keyPoints: [
        `Core concept & definitions for ${cleanTitle}`,
        `Worked example & edge cases`,
        `4-question self-check quiz`,
      ],
      lessonSummary: `Study module linked to your goal "${cleanTitle}".`,
      doubts: [],
    };
    nextTopics = [newTopic, ...state.syllabusTopics];
  }

  state = {
    ...state,
    goals: [newGoal, ...state.goals],
    syllabusTopics: nextTopics,
    userStats: {
      ...state.userStats,
      xp: state.userStats.xp + 15,
    },
  };
  persistAndNotify();
  return newGoal;
}

export function toggleMilestone(goalId, milestoneId) {
  let xpDelta = 0;
  const goals = state.goals.map((g) => {
    if (g.id !== goalId) return g;
    const milestones = g.milestones.map((m) => {
      if (m.id !== milestoneId) return m;
      const nextDone = !m.done;
      if (nextDone) xpDelta = 25;
      return { ...m, done: nextDone };
    });
    return { ...g, milestones };
  });

  state = {
    ...state,
    goals,
    userStats: {
      ...state.userStats,
      xp: state.userStats.xp + xpDelta,
    },
  };
  persistAndNotify();
}

export function toggleWeeklyStep(goalId, stepId) {
  let xpDelta = 0;
  const today = new Date().toISOString().slice(0, 10);
  const goals = state.goals.map((g) => {
    if (g.id !== goalId) return g;
    const weeklySteps = g.weeklySteps.map((s) => {
      if (s.id !== stepId) return s;
      const nextDone = !s.done;
      if (nextDone) xpDelta = 10;
      return { ...s, done: nextDone };
    });
    const progress = computeGoalProgress(weeklySteps, g.progress);
    const isComplete = progress === 100;
    return {
      ...g,
      weeklySteps,
      progress,
      status: isComplete ? "Completed" : g.status === "Completed" ? "On track" : g.status,
      completedAt: isComplete ? g.completedAt || today : null,
    };
  });

  state = {
    ...state,
    goals,
    userStats: {
      ...state.userStats,
      xp: state.userStats.xp + xpDelta,
    },
  };
  persistAndNotify();
}

export function logWeeklyCheckIn(goalId, note) {
  const clean = (note || "").trim();
  if (!clean) return;
  const today = new Date().toISOString().slice(0, 10);
  const goals = state.goals.map((g) => {
    if (g.id !== goalId) return g;
    const entry = { date: today, note: clean };
    return {
      ...g,
      status: g.progress === 100 ? "Completed" : "On track",
      checkIns: [entry, ...(g.checkIns || [])],
    };
  });
  state = {
    ...state,
    goals,
    userStats: {
      ...state.userStats,
      xp: state.userStats.xp + 15,
      streak: state.userStats.streak + 1,
    },
  };
  persistAndNotify();
}

export function archiveGoal(goalId) {
  const today = new Date().toISOString().slice(0, 10);
  state = {
    ...state,
    goals: state.goals.map((g) =>
      g.id === goalId
        ? {
            ...g,
            archived: !g.archived,
            completedAt: !g.archived ? g.completedAt || today : g.completedAt,
          }
        : g
    ),
  };
  persistAndNotify();
}

export function addSyllabusTopic({
  title,
  subject = "Custom Syllabus",
  estimatedMinutes = 60,
  analogy = "",
  keyPoints = [],
}) {
  const cleanTitle = (title || "").trim();
  if (!cleanTitle) return null;
  const topic = {
    id: `top-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: cleanTitle,
    subject,
    stage: state.lifeStage,
    status: "Not Started",
    estimatedMinutes,
    spacedRepetitionDue: false,
    lastReviewedAt: null,
    linkedGoalId: null,
    analogy: analogy || `Think of "${cleanTitle}" as a building block that connects inputs to predictable outputs.`,
    keyPoints: keyPoints.length
      ? keyPoints
      : [
          `Core definition & governing principle of ${cleanTitle}`,
          `1 worked example with edge cases`,
          `4-question self-check`,
        ],
    lessonSummary: `Structured syllabus topic for "${cleanTitle}".`,
    doubts: [],
  };
  state = {
    ...state,
    syllabusTopics: [topic, ...state.syllabusTopics],
  };
  persistAndNotify();
  return topic;
}

export function addSyllabusTopicsBulk(items) {
  const created = items
    .filter((i) => i && i.title && i.title.trim())
    .map((i, idx) => ({
      id: `top-${Date.now()}-${idx}`,
      title: i.title.trim(),
      subject: i.subject || `${state.lifeStage} Syllabus`,
      stage: state.lifeStage,
      status: "Not Started",
      estimatedMinutes: i.estimatedMinutes || 60,
      spacedRepetitionDue: Boolean(i.spacedRepetitionDue),
      lastReviewedAt: null,
      linkedGoalId: null,
      analogy: i.analogy || `Break "${i.title.trim()}" into core rules and worked examples.`,
      keyPoints: i.keyPoints || [
        `Core definition of ${i.title.trim()}`,
        `Key formula / pattern and boundary conditions`,
        `Practice problems`,
      ],
      lessonSummary: i.lessonSummary || `Structured module for "${i.title.trim()}".`,
      doubts: [],
    }));
  if (!created.length) return [];
  state = {
    ...state,
    syllabusTopics: [...created, ...state.syllabusTopics],
  };
  persistAndNotify();
  return created;
}

export function updateTopicStatus(topicId, nextStatus) {
  let xpDelta = 0;
  let linkedGoalId = null;
  const today = new Date().toISOString().slice(0, 10);

  const syllabusTopics = state.syllabusTopics.map((t) => {
    if (t.id !== topicId) return t;
    if (t.status !== "Done" && nextStatus === "Done") {
      xpDelta = 50;
    } else if (t.status === "Not Started" && nextStatus === "In Progress") {
      xpDelta = 10;
    }
    linkedGoalId = t.linkedGoalId;
    return {
      ...t,
      status: nextStatus,
      lastReviewedAt: today,
      spacedRepetitionDue: nextStatus === "Done" ? false : t.spacedRepetitionDue,
    };
  });

  let goals = state.goals;
  if (linkedGoalId && nextStatus === "Done") {
    goals = state.goals.map((g) => {
      if (g.id !== linkedGoalId) return g;
      const nextProgress = Math.min(100, g.progress + 25);
      return {
        ...g,
        progress: nextProgress,
        status: nextProgress === 100 ? "Completed" : g.status,
      };
    });
  }

  state = {
    ...state,
    syllabusTopics,
    goals,
    userStats: {
      ...state.userStats,
      xp: state.userStats.xp + xpDelta,
    },
  };
  persistAndNotify();
}

export function addTopicDoubt(topicId, question, answer) {
  const cleanQ = (question || "").trim();
  if (!cleanQ) return;
  const syllabusTopics = state.syllabusTopics.map((t) => {
    if (t.id !== topicId) return t;
    return {
      ...t,
      doubts: [...(t.doubts || []), { q: cleanQ, a: answer }],
    };
  });
  state = {
    ...state,
    syllabusTopics,
    userStats: { ...state.userStats, xp: state.userStats.xp + 5 },
  };
  persistAndNotify();
}

export function recordQuizResult(topicId, score, total) {
  const topic = state.syllabusTopics.find((t) => t.id === topicId);
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const today = new Date().toISOString().slice(0, 10);
  const entry = {
    id: `q-${Date.now()}`,
    topicId,
    topicTitle: topic ? topic.title : "Topic Quiz",
    stage: state.lifeStage,
    score,
    total,
    date: today,
  };

  let weakTopics = [...state.weakTopics];
  if (pct < 60 && !weakTopics.includes(topicId)) {
    weakTopics.push(topicId);
  } else if (pct >= 60) {
    weakTopics = weakTopics.filter((id) => id !== topicId);
  }

  const xpEarned = 20 + score * 5;
  let goals = state.goals;
  if (topic && topic.linkedGoalId && pct >= 60) {
    goals = state.goals.map((g) =>
      g.id === topic.linkedGoalId
        ? { ...g, progress: Math.min(100, g.progress + 15) }
        : g
    );
  }

  const syllabusTopics = state.syllabusTopics.map((t) =>
    t.id === topicId
      ? {
          ...t,
          spacedRepetitionDue: pct < 60,
          lastReviewedAt: today,
        }
      : t
  );

  state = {
    ...state,
    quizHistory: [entry, ...state.quizHistory],
    weakTopics,
    goals,
    syllabusTopics,
    userStats: {
      ...state.userStats,
      xp: state.userStats.xp + xpEarned,
    },
  };
  persistAndNotify();
  return { entry, xpEarned, pct };
}

export function addSearchHistory(query, format = "ELI5") {
  const clean = (query || "").trim();
  if (!clean) return;
  const item = {
    id: `sh-${Date.now()}`,
    query: clean,
    stage: state.lifeStage,
    format,
    timestamp: new Date().toISOString(),
  };
  state = {
    ...state,
    searchHistory: [item, ...state.searchHistory.slice(0, 19)],
    userStats: { ...state.userStats, xp: state.userStats.xp + 5 },
  };
  persistAndNotify();
}

export function toggleSaveItem(id) {
  const exists = state.savedItems.includes(id);
  state = {
    ...state,
    savedItems: exists
      ? state.savedItems.filter((x) => x !== id)
      : [...state.savedItems, id],
  };
  persistAndNotify();
}

export function upvoteFeedItem(id) {
  const exists = state.upvotedIds.includes(id);
  state = {
    ...state,
    upvotedIds: exists
      ? state.upvotedIds.filter((x) => x !== id)
      : [...state.upvotedIds, id],
    userStats: {
      ...state.userStats,
      xp: state.userStats.xp + (exists ? 0 : 5),
    },
  };
  persistAndNotify();
}

export function dismissFeedItem(id) {
  if (state.dismissedFeedIds.includes(id)) return;
  state = {
    ...state,
    dismissedFeedIds: [...state.dismissedFeedIds, id],
  };
  persistAndNotify();
}

export function clearStore() {
  state = createInitialState();
  persistAndNotify();
}
