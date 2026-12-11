/**
 * CareerMitra Data Schemas & Stage Constants
 * ---------------------------------------------------------------------------
 * Dedicated schema & constants file for external dataset integration.
 * Plug your external API / JSON records into `hydrateDataset(data)` in
 * `/lib/store.js` matching the shapes documented below.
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
 * Reference object shapes for external dataset imports (`hydrateDataset(data)`):
 *
 * @typedef {Object} Goal
 * @property {string} id
 * @property {string} title
 * @property {"Learning"|"Career"|"Financial"|"Health"|"Personal"} category
 * @property {"Child"|"Student"|"Young Pro"|"Adult"} stage
 * @property {string} deadline - ISO date string (YYYY-MM-DD)
 * @property {number} progress - 0..100
 * @property {"On track"|"Needs check-in"|"Completed"} status
 * @property {string} linkedSection - "Syllabus" | "Opportunities" | "Finance" | "Habit"
 * @property {string} costTip
 * @property {boolean} archived
 * @property {string|null} completedAt
 * @property {Array<{date: string, note: string}>} checkIns
 * @property {Array<{id: string, title: string, done: boolean}>} milestones
 * @property {Array<{id: string, title: string, done: boolean}>} weeklySteps
 *
 * @typedef {Object} SyllabusTopic
 * @property {string} id
 * @property {string} title
 * @property {string} subject
 * @property {"Child"|"Student"|"Young Pro"|"Adult"} stage
 * @property {"Not Started"|"In Progress"|"Done"} status
 * @property {number} estimatedMinutes
 * @property {boolean} spacedRepetitionDue
 * @property {string|null} lastReviewedAt
 * @property {string|null} linkedGoalId
 * @property {string} analogy
 * @property {string[]} keyPoints
 * @property {string} lessonSummary
 * @property {Array<{q: string, a: string}>} doubts
 *
 * @typedef {Object} QuizHistoryEntry
 * @property {string} id
 * @property {string} topicId
 * @property {string} topicTitle
 * @property {"Child"|"Student"|"Young Pro"|"Adult"} stage
 * @property {number} score
 * @property {number} total
 * @property {string} date
 *
 * @typedef {Object} SearchHistoryEntry
 * @property {string} id
 * @property {string} query
 * @property {"Child"|"Student"|"Young Pro"|"Adult"} stage
 * @property {"ELI5"|"Technical Deep Dive"|"Step-by-Step"|"Comparison Table"} format
 * @property {string} timestamp
 *
 * @typedef {Object} FeedItem
 * @property {string} id
 * @property {"article"|"opportunity"|"quiz"|"goal_nudge"|"trending_field"} type
 * @property {string} title
 * @property {string} summary
 * @property {string} source
 * @property {string} credibilityTier
 * @property {Array<"Child"|"Student"|"Young Pro"|"Adult">} stages
 * @property {string[]} tags
 * @property {boolean} trending
 * @property {string} date
 * @property {string[]} explainBullets
 * @property {string} explainSummary
 *
 * @typedef {Object} OpportunityItem
 * @property {string} id
 * @property {"Scholarships"|"Internships & Jobs"|"Courses"|"Events"} category
 * @property {string} title
 * @property {string} source
 * @property {string} summary
 * @property {string} deadline
 * @property {number} matchScore
 * @property {Array<"Child"|"Student"|"Young Pro"|"Adult">} stages
 *
 * @typedef {Object} NetworkPerson
 * @property {string} id
 * @property {string} name
 * @property {string} role
 * @property {string} matchReason
 * @property {number} matchScore
 * @property {string[]} tags
 * @property {Array<"Child"|"Student"|"Young Pro"|"Adult">} stages
 *
 * @typedef {Object} FinanceBudget
 * @property {string} id
 * @property {string} category
 * @property {number} spent
 * @property {number} limit
 *
 * @typedef {Object} FinanceTransaction
 * @property {string} id
 * @property {string} title
 * @property {string} category
 * @property {string} date
 * @property {number} amount
 *
 * @typedef {Object} DashboardActivity
 * @property {string} id
 * @property {string} icon
 * @property {string} text
 * @property {string} timeLabel
 */
export const SCHEMA_VERSION = 2;
