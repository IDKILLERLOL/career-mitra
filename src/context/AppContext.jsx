import React, { createContext, useContext, useEffect, useState } from "react";
import { LIFE_STAGES, SCHEMA_VERSION, STAGE_META } from "../data/schemas";

export const STORAGE_KEY = "careermitra_spa_v1";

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
    quizScores: [],
    weakTopics: [],
    searchHistory: [],
    feedItems: [],
    opportunities: [],
    networkNodes: [],
    transactions: [],
    budgets: [],
    dashboardActivities: [],
    savedItems: [],
    upvotedIds: [],
    dismissedFeedIds: [],
  };
}

function loadInitialState() {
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

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, setState] = useState(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const stageMeta = STAGE_META[state.lifeStage] || STAGE_META.Student;

  const setLifeStage = (stage) => {
    if (!LIFE_STAGES.includes(stage)) return;
    setState((prev) => ({ ...prev, lifeStage: stage }));
  };

  const hydrateDataset = (partialData = {}) => {
    if (!partialData || typeof partialData !== "object") return;
    setState((prev) => ({
      ...prev,
      ...partialData,
      userStats: { ...prev.userStats, ...(partialData.userStats || {}) },
    }));
  };

  const addGoal = ({
    title,
    category = "Learning",
    deadline = "",
    costTip = "",
    milestones = null,
    weeklySteps = null,
  }) => {
    const cleanTitle = (title || "").trim();
    if (!cleanTitle) return null;

    const id = `goal-${Date.now()}`;
    const stage = state.lifeStage;

    const defaultMilestones =
      milestones && milestones.length
        ? milestones.map((m, idx) => ({ id: `${id}-m${idx + 1}`, title: m.title || m, done: Boolean(m.done) }))
        : [
            { id: `${id}-m1`, title: `Map baseline & resources for ${cleanTitle}`, done: false },
            { id: `${id}-m2`, title: "Complete core execution sprint", done: false },
            { id: `${id}-m3`, title: "Practice & validate milestone", done: false },
            { id: `${id}-m4`, title: "Final review & completion", done: false },
          ];

    const defaultWeekly =
      weeklySteps && weeklySteps.length
        ? weeklySteps.map((s, idx) => ({ id: `${id}-w${idx + 1}`, title: s.title || s, done: Boolean(s.done) }))
        : [
            { id: `${id}-w1`, title: "Week 1: Set up toolkit & schedule", done: false },
            { id: `${id}-w2`, title: "Week 2: Complete first 30% action block", done: false },
            { id: `${id}-w3`, title: "Week 3: Mid-point review & adjust pace", done: false },
            { id: `${id}-w4`, title: "Week 4: Final sprint & self-check", done: false },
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

    const linkedTopic =
      category === "Learning"
        ? {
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
              "Worked example & edge cases",
              "4-question self-check quiz",
            ],
            lessonSummary: `Study module linked to your goal "${cleanTitle}".`,
            doubts: [],
          }
        : null;

    setState((prev) => ({
      ...prev,
      goals: [newGoal, ...prev.goals],
      syllabusTopics: linkedTopic ? [linkedTopic, ...prev.syllabusTopics] : prev.syllabusTopics,
      userStats: { ...prev.userStats, xp: prev.userStats.xp + 15 },
    }));

    return newGoal;
  };

  const toggleMilestone = (goalId, milestoneId) => {
    setState((prev) => {
      let xpDelta = 0;
      const goals = prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const milestones = g.milestones.map((m) => {
          if (m.id !== milestoneId) return m;
          if (!m.done) xpDelta = 25;
          return { ...m, done: !m.done };
        });
        return { ...g, milestones };
      });
      return {
        ...prev,
        goals,
        userStats: { ...prev.userStats, xp: prev.userStats.xp + xpDelta },
      };
    });
  };

  const toggleWeeklyStep = (goalId, stepId) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      let xpDelta = 0;
      const goals = prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const weeklySteps = g.weeklySteps.map((s) => {
          if (s.id !== stepId) return s;
          if (!s.done) xpDelta = 10;
          return { ...s, done: !s.done };
        });
        const doneCount = weeklySteps.filter((s) => s.done).length;
        const progress = weeklySteps.length ? Math.round((doneCount / weeklySteps.length) * 100) : g.progress;
        const isComplete = progress === 100;
        return {
          ...g,
          weeklySteps,
          progress,
          status: isComplete ? "Completed" : g.status === "Completed" ? "On track" : g.status,
          completedAt: isComplete ? g.completedAt || today : null,
        };
      });
      return {
        ...prev,
        goals,
        userStats: { ...prev.userStats, xp: prev.userStats.xp + xpDelta },
      };
    });
  };

  const logWeeklyCheckIn = (goalId, note) => {
    const clean = (note || "").trim();
    if (!clean) return;
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              status: g.progress === 100 ? "Completed" : "On track",
              checkIns: [{ date: today, note: clean }, ...(g.checkIns || [])],
            }
          : g
      ),
      userStats: {
        ...prev.userStats,
        xp: prev.userStats.xp + 15,
        streak: prev.userStats.streak + 1,
      },
    }));
  };

  const archiveGoal = (goalId) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? { ...g, archived: !g.archived, completedAt: !g.archived ? g.completedAt || today : g.completedAt }
          : g
      ),
    }));
  };

  const addSyllabusTopicsBulk = (items) => {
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
          "Key formula / pattern and boundary conditions",
          "Practice problems",
        ],
        lessonSummary: i.lessonSummary || `Structured module for "${i.title.trim()}".`,
        doubts: [],
      }));
    if (!created.length) return [];
    setState((prev) => ({ ...prev, syllabusTopics: [...created, ...prev.syllabusTopics] }));
    return created;
  };

  const updateTopicStatus = (topicId, nextStatus) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      let xpDelta = 0;
      let linkedGoalId = null;
      const syllabusTopics = prev.syllabusTopics.map((t) => {
        if (t.id !== topicId) return t;
        if (t.status !== "Done" && nextStatus === "Done") xpDelta = 50;
        else if (t.status === "Not Started" && nextStatus === "In Progress") xpDelta = 10;
        linkedGoalId = t.linkedGoalId;
        return {
          ...t,
          status: nextStatus,
          lastReviewedAt: today,
          spacedRepetitionDue: nextStatus === "Done" ? false : t.spacedRepetitionDue,
        };
      });

      const goals =
        linkedGoalId && nextStatus === "Done"
          ? prev.goals.map((g) => {
              if (g.id !== linkedGoalId) return g;
              const nextProgress = Math.min(100, g.progress + 25);
              return { ...g, progress: nextProgress, status: nextProgress === 100 ? "Completed" : g.status };
            })
          : prev.goals;

      return {
        ...prev,
        syllabusTopics,
        goals,
        userStats: { ...prev.userStats, xp: prev.userStats.xp + xpDelta },
      };
    });
  };

  const addTopicDoubt = (topicId, question, answer) => {
    const cleanQ = (question || "").trim();
    if (!cleanQ) return;
    setState((prev) => ({
      ...prev,
      syllabusTopics: prev.syllabusTopics.map((t) =>
        t.id === topicId ? { ...t, doubts: [...(t.doubts || []), { q: cleanQ, a: answer }] } : t
      ),
      userStats: { ...prev.userStats, xp: prev.userStats.xp + 5 },
    }));
  };

  const recordQuizResult = (topicId, score, total) => {
    const topic = state.syllabusTopics.find((t) => t.id === topicId);
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    const today = new Date().toISOString().slice(0, 10);
    const xpEarned = 20 + score * 5;
    const entry = {
      id: `q-${Date.now()}`,
      topicId,
      topicTitle: topic ? topic.title : "Topic Quiz",
      stage: state.lifeStage,
      score,
      total,
      date: today,
    };

    setState((prev) => {
      let weakTopics = [...prev.weakTopics];
      if (pct < 60 && !weakTopics.includes(topicId)) weakTopics.push(topicId);
      else if (pct >= 60) weakTopics = weakTopics.filter((id) => id !== topicId);

      const goals =
        topic && topic.linkedGoalId && pct >= 60
          ? prev.goals.map((g) =>
              g.id === topic.linkedGoalId ? { ...g, progress: Math.min(100, g.progress + 15) } : g
            )
          : prev.goals;

      const syllabusTopics = prev.syllabusTopics.map((t) =>
        t.id === topicId ? { ...t, spacedRepetitionDue: pct < 60, lastReviewedAt: today } : t
      );

      return {
        ...prev,
        quizScores: [entry, ...prev.quizScores],
        weakTopics,
        goals,
        syllabusTopics,
        userStats: { ...prev.userStats, xp: prev.userStats.xp + xpEarned },
      };
    });

    return { entry, xpEarned, pct };
  };

  const addSearchHistory = (query, format = "ELI5") => {
    const clean = (query || "").trim();
    if (!clean) return;
    const item = {
      id: `sh-${Date.now()}`,
      query: clean,
      stage: state.lifeStage,
      format,
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      searchHistory: [item, ...prev.searchHistory.slice(0, 19)],
      userStats: { ...prev.userStats, xp: prev.userStats.xp + 5 },
    }));
  };

  const toggleSaveItem = (id) => {
    setState((prev) => ({
      ...prev,
      savedItems: prev.savedItems.includes(id)
        ? prev.savedItems.filter((x) => x !== id)
        : [...prev.savedItems, id],
    }));
  };

  const upvoteFeedItem = (id) => {
    setState((prev) => {
      const exists = prev.upvotedIds.includes(id);
      return {
        ...prev,
        upvotedIds: exists ? prev.upvotedIds.filter((x) => x !== id) : [...prev.upvotedIds, id],
        userStats: { ...prev.userStats, xp: prev.userStats.xp + (exists ? 0 : 5) },
      };
    });
  };

  const dismissFeedItem = (id) => {
    setState((prev) =>
      prev.dismissedFeedIds.includes(id)
        ? prev
        : { ...prev, dismissedFeedIds: [...prev.dismissedFeedIds, id] }
    );
  };

  const value = {
    state,
    stageMeta,
    setLifeStage,
    hydrateDataset,
    addGoal,
    toggleMilestone,
    toggleWeeklyStep,
    logWeeklyCheckIn,
    archiveGoal,
    addSyllabusTopicsBulk,
    updateTopicStatus,
    addTopicDoubt,
    recordQuizResult,
    addSearchHistory,
    toggleSaveItem,
    upvoteFeedItem,
    dismissFeedItem,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
