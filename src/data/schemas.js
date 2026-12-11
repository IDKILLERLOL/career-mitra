/**
 * CareerMitra Data Schemas & Stage Constants
 * ---------------------------------------------------------------------------
 * Dedicated schema & constants file for external dataset integration.
 * Pass external records into `hydrateDataset(data)` from `useApp()` (AppContext.jsx).
 */

export const LIFE_STAGES = ["Child", "Student", "Young Pro", "Adult"];

export const STAGE_META = {
  Child: {
    id: "Child",
    label: "Child",
    dotClass: "bg-stage-child",
    personaName: "Child Profile",
    personaSubtitle: "Early Learner",
    features: {
      learnExplore: true,
      syllabusQuiz: true,
      goals: true,
      feed: true,
      opportunities: false,
      finance: false,
      network: false,
    },
  },
  Student: {
    id: "Student",
    label: "Student",
    dotClass: "bg-stage-student",
    personaName: "Student Profile",
    personaSubtitle: "School / University Learner",
    features: {
      learnExplore: true,
      syllabusQuiz: true,
      goals: true,
      feed: true,
      opportunities: true,
      finance: false,
      network: true,
    },
  },
  "Young Pro": {
    id: "Young Pro",
    label: "Young Pro",
    dotClass: "bg-stage-young-pro",
    personaName: "Young Pro Profile",
    personaSubtitle: "Early Career Professional",
    features: {
      learnExplore: true,
      syllabusQuiz: false,
      goals: true,
      feed: true,
      opportunities: true,
      finance: true,
      network: true,
    },
  },
  Adult: {
    id: "Adult",
    label: "Adult",
    dotClass: "bg-stage-adult",
    personaName: "Adult Profile",
    personaSubtitle: "Established Professional",
    features: {
      learnExplore: true,
      syllabusQuiz: false,
      goals: true,
      feed: true,
      opportunities: false,
      finance: true,
      network: true,
    },
  },
};

/**
 * Reference shapes for external dataset imports (`hydrateDataset(data)`):
 *
 * Goal: { id, title, category: "Learning"|"Career"|"Financial"|"Health"|"Personal",
 *   stage, deadline, progress, status: "On track"|"Needs check-in"|"Completed",
 *   linkedSection, costTip, archived, completedAt, checkIns: [{date, note}],
 *   milestones: [{id, title, done}], weeklySteps: [{id, title, done}] }
 *
 * SyllabusTopic: { id, title, subject, stage, status: "Not Started"|"In Progress"|"Done",
 *   estimatedMinutes, spacedRepetitionDue, lastReviewedAt, linkedGoalId,
 *   analogy, keyPoints: string[], lessonSummary, doubts: [{q, a}] }
 *
 * QuizScore: { id, topicId, topicTitle, stage, score, total, date }
 *
 * SearchHistoryEntry: { id, query, stage, format, timestamp }
 *
 * FeedItem: { id, type: "article"|"opportunity"|"quiz"|"goal_nudge"|"trending_field",
 *   title, summary, source, credibilityTier, stages: string[], tags: string[],
 *   trending: boolean, date, explainBullets: string[], explainSummary }
 *
 * OpportunityItem: { id, category: "Scholarships"|"Internships & Jobs"|"Courses"|"Events",
 *   title, source, summary, deadline, matchScore, stages: string[] }
 *
 * NetworkNode: { id, name, role, matchReason, matchScore, tags: string[], stages: string[] }
 *
 * Transaction: { id, title, category, date, amount }
 * Budget: { id, category, spent, limit }
 * DashboardActivity: { id, icon, text, timeLabel }
 */
export const SCHEMA_VERSION = 3;
