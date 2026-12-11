/**
 * CareerMitra Persistent Client-Side Store
 * Zero-dependency reactive store backed by localStorage.
 * Powers Learn, Goals, and Feed across all 4 Life Stages:
 * Child, Student, Young Pro, and Adult.
 */

export const STORAGE_KEY = "careermitra_store_v1";

export const LIFE_STAGES = ["Child", "Student", "Young Pro", "Adult"];

export const STAGE_META = {
  Child: {
    id: "Child",
    label: "Child",
    dotClass: "bg-stage-child",
    personaName: "Aarav Verma",
    personaSubtitle: "Class 6 · Curious Explorer · Bengaluru",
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
    personaName: "Riya Sharma",
    personaSubtitle: "Class 12 PCB · NEET 2027 · Lucknow",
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
    personaName: "Arjun Mehta",
    personaSubtitle: "Software Engineer · 2 YOE · Pune",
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
    personaName: "Meera Nair",
    personaSubtitle: "Product Lead · Planning 5-Year Home · Mumbai",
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

export function createInitialState() {
  return {
    version: 1,
    lifeStage: "Student",
    userStats: {
      xp: 1240,
      streak: 12,
      lastActiveDate: "2026-12-11",
    },
    goals: [
      // Child goals
      {
        id: "goal-child-1",
        title: "Master Solar System & Fractions",
        category: "Learning",
        stage: "Child",
        deadline: "2027-02-15",
        progress: 50,
        status: "On track",
        linkedSection: "Syllabus",
        costTip: "Use free NCERT Diksha interactive simulations instead of paid workbooks.",
        archived: false,
        milestones: [
          { id: "m-c1-1", title: "Finish Planets & Orbits lesson", done: true },
          { id: "m-c1-2", title: "Score 80%+ on Fractions Basics quiz", done: false },
        ],
        weeklySteps: [
          { id: "w-c1-1", title: "Practice 10 fraction puzzles", done: true },
          { id: "w-c1-2", title: "Draw labeled solar system chart", done: false },
        ],
      },
      {
        id: "goal-child-2",
        title: "Build a Baking Soda Volcano Model",
        category: "Personal",
        stage: "Child",
        deadline: "2027-01-20",
        progress: 50,
        status: "On track",
        linkedSection: "Learn",
        costTip: "Reuse cardboard & kitchen vinegar — total cost under ₹80.",
        archived: false,
        milestones: [
          { id: "m-c2-1", title: "Build cardboard cone base", done: true },
          { id: "m-c2-2", title: "Test safe acid-base eruption", done: false },
        ],
        weeklySteps: [
          { id: "w-c2-1", title: "Gather recycled newspaper & glue", done: true },
        ],
      },

      // Student goals (Riya Sharma)
      {
        id: "goal-student-1",
        title: "NEET 2027 Preparation (Class 12 PCB)",
        category: "Learning",
        stage: "Student",
        deadline: "2027-05-15",
        progress: 48,
        status: "On track",
        linkedSection: "Syllabus",
        costTip: "Focus on NCERT line-by-line + free NPTEL/NTA Abhyas mock papers before buying test series.",
        archived: false,
        milestones: [
          { id: "m-s1-1", title: "Complete Genetics & Molecular Basis", done: true },
          { id: "m-s1-2", title: "Finish Physics Thermodynamics", done: false },
          { id: "m-s1-3", title: "Master Organic Chemistry Mechanisms", done: false },
        ],
        weeklySteps: [
          { id: "w-s1-1", title: "Solve 45 NCERT Biology MCQs", done: true },
          { id: "w-s1-2", title: "Revise First Law of Thermodynamics notes", done: false },
        ],
      },
      {
        id: "goal-student-2",
        title: "Master Core DSA for Coding Olympiads",
        category: "Learning",
        stage: "Student",
        deadline: "2027-03-01",
        progress: 50,
        status: "On track",
        linkedSection: "Syllabus",
        costTip: "Use free CS50 + VisuAlgo visualizations instead of paid bootcamps.",
        archived: false,
        milestones: [
          { id: "m-s2-1", title: "Understand Linked Lists & Pointers", done: true },
          { id: "m-s2-2", title: "Solve 15 Binary Tree traversals", done: false },
        ],
        weeklySteps: [
          { id: "w-s2-1", title: "Trace pointer reversal step-by-step", done: true },
        ],
      },
      {
        id: "goal-student-3",
        title: "Apply to 3 Science Scholarships",
        category: "Career",
        stage: "Student",
        deadline: "2026-12-23",
        progress: 67,
        status: "On track",
        linkedSection: "Opportunities",
        costTip: "Apply via National Scholarship Portal (NSP) directly — zero agent fees.",
        archived: false,
        milestones: [
          { id: "m-s3-1", title: "Upload Class 11 marksheet & income cert", done: true },
          { id: "m-s3-2", title: "Submit INSPIRE SHE application", done: true },
          { id: "m-s3-3", title: "Submit Vidyasaarathi NSDL form", done: false },
        ],
        weeklySteps: [
          { id: "w-s3-1", title: "Verify bonafide certificate from school", done: false },
        ],
      },
      {
        id: "goal-student-4",
        title: "Sleep 7.5 hours before exams",
        category: "Health",
        stage: "Student",
        deadline: "2027-05-01",
        progress: 80,
        status: "On track",
        linkedSection: "Habit",
        costTip: "Keep phone outside bedroom after 10:30 PM.",
        archived: false,
        milestones: [
          { id: "m-s4-1", title: "5 of 7 nights on target this week", done: true },
        ],
        weeklySteps: [
          { id: "w-s4-1", title: "Wind down with 10 min light reading", done: true },
        ],
      },

      // Young Pro goals (Arjun Mehta)
      {
        id: "goal-yp-1",
        title: "AWS Solutions Architect Associate Certification",
        category: "Learning",
        stage: "Young Pro",
        deadline: "2027-02-28",
        progress: 50,
        status: "On track",
        linkedSection: "Learn",
        costTip: "Use AWS Skill Builder free tier + 50% exam discount voucher from AWS Educate/Events.",
        archived: false,
        milestones: [
          { id: "m-yp1-1", title: "Complete IAM, VPC & EC2 fundamentals", done: true },
          { id: "m-yp1-2", title: "Score 80%+ on 2 practice exams", done: false },
        ],
        weeklySteps: [
          { id: "w-yp1-1", title: "Build a serverless S3 + Lambda mini project", done: false },
        ],
      },
      {
        id: "goal-yp-2",
        title: "Build ₹3,00,000 Emergency Fund",
        category: "Financial",
        stage: "Young Pro",
        deadline: "2027-08-01",
        progress: 60,
        status: "On track",
        linkedSection: "Finance",
        costTip: "Park in a sweep-in FD or liquid mutual fund (~6.8% p.a.) instead of idle savings.",
        archived: false,
        milestones: [
          { id: "m-yp2-1", title: "Save first ₹1,50,000 (3 months expenses)", done: true },
          { id: "m-yp2-2", title: "Automate ₹15,000 monthly SIP on salary day", done: true },
          { id: "m-yp2-3", title: "Reach ₹3,00,000 target", done: false },
        ],
        weeklySteps: [
          { id: "w-yp2-1", title: "Audit unused OTT subscriptions", done: true },
        ],
      },
      {
        id: "goal-yp-3",
        title: "Transition to Senior Backend Engineer Role",
        category: "Career",
        stage: "Young Pro",
        deadline: "2027-06-30",
        progress: 33,
        status: "Needs check-in",
        linkedSection: "Opportunities",
        costTip: "Practice system design with free ByteByteGo & Designing Data-Intensive Applications notes.",
        archived: false,
        milestones: [
          { id: "m-yp3-1", title: "Lead 1 production microservice migration", done: true },
          { id: "m-yp3-2", title: "Do 4 mock system design interviews", done: false },
          { id: "m-yp3-3", title: "Get 2 warm referrals via Network", done: false },
        ],
        weeklySteps: [
          { id: "w-yp3-1", title: "Message 1 senior mentor on CareerMitra", done: false },
        ],
      },

      // Adult goals (Meera Nair)
      {
        id: "goal-adult-1",
        title: "Save ₹25,00,000 Home Downpayment in 5 Years",
        category: "Financial",
        stage: "Adult",
        deadline: "2031-12-01",
        progress: 40,
        status: "On track",
        linkedSection: "Finance",
        costTip: "Use a 60:40 Nifty 50 Index + Short-Term Debt SIP; step up SIP by 10% every appraisal.",
        archived: false,
        milestones: [
          { id: "m-a1-1", title: "Reach ₹10,00,000 corpus milestone", done: true },
          { id: "m-a1-2", title: "Compare home loan pre-approval rates (SBI/HDFC)", done: false },
          { id: "m-a1-3", title: "Reach ₹25,00,000 target", done: false },
        ],
        weeklySteps: [
          { id: "w-a1-1", title: "Review monthly expense ratio vs ₹35k SIP", done: true },
        ],
      },
      {
        id: "goal-adult-2",
        title: "Master Index Funds & Tax-Loss Harvesting",
        category: "Learning",
        stage: "Adult",
        deadline: "2027-03-31",
        progress: 50,
        status: "On track",
        linkedSection: "Learn",
        costTip: "Choose Direct Plan Growth index funds (0.15% TER) over Regular plans (1.1% TER).",
        archived: false,
        milestones: [
          { id: "m-a2-1", title: "Compare Nifty 50 vs Nifty Next 50 tracking error", done: true },
          { id: "m-a2-2", title: "Optimize ₹1.25L LTCG exemption before March 31", done: false },
        ],
        weeklySteps: [
          { id: "w-a2-1", title: "Check Zerodha Coin / Kuvera portfolio overlap", done: false },
        ],
      },
    ],

    syllabusTopics: [
      // Child topics
      {
        id: "top-child-1",
        title: "The Solar System & Planetary Orbits",
        subject: "Science · Class 6",
        stage: "Child",
        status: "Done",
        estimatedMinutes: 25,
        spacedRepetitionDue: false,
        lastReviewedAt: "2026-12-09",
        linkedGoalId: "goal-child-1",
        lessonSummary:
          "Eight planets orbit the Sun in elliptical paths held by gravity. Inner rocky planets (Mercury–Mars) are smaller; outer gas/ice giants (Jupiter–Neptune) are much larger.",
        doubts: [],
      },
      {
        id: "top-child-2",
        title: "Fractions & Equivalent Ratios",
        subject: "Mathematics · Class 6",
        stage: "Child",
        status: "In Progress",
        estimatedMinutes: 30,
        spacedRepetitionDue: true,
        lastReviewedAt: "2026-12-06",
        linkedGoalId: "goal-child-1",
        lessonSummary:
          "A fraction represents equal parts of a whole. Multiplying or dividing numerator and denominator by the same non-zero number creates an equivalent fraction.",
        doubts: [],
      },

      // Student topics (Class 12 PCB & DSA)
      {
        id: "top-stu-1",
        title: "Physics: Laws of Thermodynamics",
        subject: "Class 12 Physics · NEET",
        stage: "Student",
        status: "In Progress",
        estimatedMinutes: 45,
        spacedRepetitionDue: true,
        lastReviewedAt: "2026-12-07",
        linkedGoalId: "goal-student-1",
        lessonSummary:
          "First Law: ΔU = Q - W (conservation of energy). Second Law: heat flows spontaneously from hotter to colder bodies, and entropy of an isolated system never decreases.",
        doubts: [
          {
            q: "When is work W positive in physics vs chemistry NCERT?",
            a: "In Physics NCERT, W is work done BY the system (ΔU = Q - W). In Chemistry NCERT, W is work done ON the system (ΔU = q + w).",
          },
        ],
      },
      {
        id: "top-stu-2",
        title: "Biology: Molecular Basis of Inheritance",
        subject: "Class 12 Biology · NEET",
        stage: "Student",
        status: "Done",
        estimatedMinutes: 50,
        spacedRepetitionDue: false,
        lastReviewedAt: "2026-12-10",
        linkedGoalId: "goal-student-1",
        lessonSummary:
          "DNA replication is semiconservative (Meselson-Stahl). Transcription converts DNA to mRNA via RNA polymerase; translation decodes codons on ribosomes.",
        doubts: [],
      },
      {
        id: "top-stu-3",
        title: "Chemistry: Aldehydes, Ketones & Carboxylic Acids",
        subject: "Class 12 Chemistry · NEET",
        stage: "Student",
        status: "Not Started",
        estimatedMinutes: 55,
        spacedRepetitionDue: true,
        lastReviewedAt: null,
        linkedGoalId: "goal-student-1",
        lessonSummary:
          "Carbonyl carbon is electrophilic due to oxygen's electronegativity. Aldehydes are more reactive than ketones toward nucleophilic addition due to less steric hindrance.",
        doubts: [],
      },
      {
        id: "top-stu-4",
        title: "DSA: Singly & Doubly Linked Lists",
        subject: "Computer Science · DSA",
        stage: "Student",
        status: "In Progress",
        estimatedMinutes: 40,
        spacedRepetitionDue: false,
        lastReviewedAt: "2026-12-10",
        linkedGoalId: "goal-student-2",
        lessonSummary:
          "Linked lists store nodes dynamically with data + next pointer. O(1) insertion/deletion at head, O(n) random access. Master fast/slow pointers for cycle detection.",
        doubts: [],
      },
    ],

    quizHistory: [
      {
        id: "q-1",
        topicId: "top-stu-2",
        topicTitle: "Biology: Molecular Basis of Inheritance",
        stage: "Student",
        score: 9,
        total: 10,
        date: "2026-12-10",
      },
      {
        id: "q-2",
        topicId: "top-stu-1",
        topicTitle: "Physics: Laws of Thermodynamics",
        stage: "Student",
        score: 5,
        total: 10,
        date: "2026-12-08",
      },
      {
        id: "q-3",
        topicId: "top-child-1",
        topicTitle: "The Solar System & Planetary Orbits",
        stage: "Child",
        score: 4,
        total: 5,
        date: "2026-12-09",
      },
    ],

    weakTopics: ["top-stu-1"],

    searchHistory: [
      {
        id: "sh-1",
        query: "How does a TV work?",
        stage: "Student",
        format: "Explain simply",
        timestamp: "2026-12-11T10:30:00Z",
      },
      {
        id: "sh-2",
        query: "Explain linked lists with an example",
        stage: "Student",
        format: "Step by step",
        timestamp: "2026-12-10T16:15:00Z",
      },
      {
        id: "sh-3",
        query: "Direct vs Regular Mutual Funds in India",
        stage: "Adult",
        format: "Compare",
        timestamp: "2026-12-09T19:00:00Z",
      },
    ],

    feedItems: [
      // Child
      {
        id: "feed-child-1",
        type: "article",
        title: "Why is the sky blue during the day and orange at sunset?",
        summary: "Rayleigh scattering bends shorter blue light waves across the atmosphere during midday, while sunset light travels further leaving warm reds and oranges.",
        source: "ISRO / NASA Space Place",
        credibilityTier: "Tier 1: ISRO / NASA",
        stages: ["Child"],
        tags: ["Science", "Solar System"],
        trending: true,
        date: "11 Dec 2026",
        explainBullets: [
          "Sunlight contains all rainbow colors mixed together as white light.",
          "Air molecules scatter short blue waves in every direction like tiny pinballs.",
          "At sunset, light travels through thicker air so blue scatters away, leaving red and orange.",
        ],
        explainSummary: "Sunlight has all rainbow colors. Air molecules bounce blue light everywhere like a pinball machine!",
      },
      {
        id: "feed-child-2",
        type: "quiz",
        title: "5-Minute Quiz: Fractions & Ratios",
        summary: "Test equivalent fractions with pizza slices and cricket run-rate puzzles.",
        source: "NCERT Diksha",
        credibilityTier: "Tier 1: NCERT",
        stages: ["Child"],
        tags: ["Fractions", "Math"],
        trending: false,
        date: "11 Dec 2026",
        explainBullets: [
          "Equivalent fractions represent the same portion of a whole.",
          "Multiply or divide top and bottom by the same non-zero number.",
          "Used daily in cricket run-rates and recipe ratios.",
        ],
        explainSummary: "Quick 5-question check tied to your Class 6 Maths goal.",
      },
      {
        id: "feed-child-3",
        type: "trending_field",
        title: "ISRO Chandrayaan-4 Sample Return Mission: Student Explainer",
        summary: "How India's upcoming lunar mission plans to bring moon rock samples safely back to Earth.",
        source: "ISRO",
        credibilityTier: "Tier 1: ISRO",
        stages: ["Child", "Student"],
        tags: ["Space", "Science"],
        trending: true,
        date: "11 Dec 2026",
        explainBullets: [
          "Two spacecraft modules dock in lunar orbit before returning to Earth.",
          "Robotic drills collect regolith from the Moon's south polar region.",
          "Heat shields protect samples during 11 km/s atmospheric re-entry.",
        ],
        explainSummary: "Builds curiosity in space physics and orbital mechanics.",
      },

      // Student
      {
        id: "feed-stu-1",
        type: "article",
        title: "NCERT Physics: Why Sign Conventions Matter in Thermodynamics",
        summary: "Avoid the #1 NEET trap between Physics (W = work by system) and Chemistry (w = work on system) with a 2-step check.",
        source: "NCERT & NTA Abhyas",
        credibilityTier: "Tier 1: NCERT / NTA",
        stages: ["Student"],
        tags: ["NEET", "Thermodynamics"],
        trending: true,
        date: "11 Dec 2026",
        explainBullets: [
          "Physics NCERT defines W as work done BY the system (ΔU = Q - W).",
          "Chemistry NCERT defines w as work done ON the system (ΔU = q + w).",
          "Always verify the subject's convention before substituting expansion/compression signs.",
        ],
        explainSummary: "Directly prevents negative-marking mistakes in your NEET 2027 Physics Thermodynamics prep.",
      },
      {
        id: "feed-stu-2",
        type: "opportunity",
        title: "INSPIRE Scholarship (SHE) — ₹80,000/yr closes 23 Dec 2026",
        summary: "Top 1% Class 12 science students pursuing B.Sc./Integrated M.Sc. in natural sciences qualify for ₹80,000 annual support.",
        source: "Dept. of Science & Tech (GoI)",
        credibilityTier: "Tier 1: GoI DST",
        stages: ["Student"],
        tags: ["Scholarships", "Science"],
        trending: true,
        date: "10 Dec 2026",
        explainBullets: [
          "Provides ₹80,000/year (₹60k cash + ₹20k mentorship) for 5 years.",
          "Open to top 1% Class 12 board scorers in natural/basic sciences.",
          "Apply directly on the official INSPIRE portal before 23 Dec 2026.",
        ],
        explainSummary: "Linked to your 'Apply to 3 Science Scholarships' goal.",
      },
      {
        id: "feed-stu-3",
        type: "goal_nudge",
        title: "Spaced Repetition Due: Physics Thermodynamics (50% last score)",
        summary: "You scored 5/10 two days ago. A 10-minute revision + retake can boost your goal progress.",
        source: "CareerMitra Coach",
        credibilityTier: "Tier 1: CareerMitra",
        stages: ["Student"],
        tags: ["NEET", "Revision"],
        trending: false,
        date: "11 Dec 2026",
        explainBullets: [
          "Topics below 60% decay rapidly without a 48-hour review.",
          "Revising weak sub-concepts first yields the fastest score jump.",
          "Scoring >= 60% clears the Weak Topic flag and boosts Goal progress.",
        ],
        explainSummary: "Revising weak topics within 48 hours doubles long-term recall before board & entrance exams.",
      },
      {
        id: "feed-stu-4",
        type: "trending_field",
        title: "Linked Lists vs Arrays: When Pointer Traversal Beats Indexing",
        summary: "Understand O(1) head insertion, memory locality, and why modern CPUs still prefer contiguous arrays for small lists.",
        source: "MIT OpenCourseWare / IEEE",
        credibilityTier: "Tier 1: MIT OCW / IEEE",
        stages: ["Student", "Young Pro"],
        tags: ["DSA", "CS"],
        trending: true,
        date: "09 Dec 2026",
        explainBullets: [
          "Arrays sit contiguously in RAM, giving fast CPU L1/L2 cache hits.",
          "Linked lists chain heap nodes via pointers for O(1) insert/delete at known positions.",
          "Use arrays for random access; use linked lists for LRU caches & queues.",
        ],
        explainSummary: "Core concept for your DSA Olympiad & backend interview prep.",
      },

      // Young Pro
      {
        id: "feed-yp-1",
        type: "article",
        title: "AWS SAA-C03 Study Guide: VPC Peering vs Transit Gateway",
        summary: "Know when to pick simple 1-to-1 VPC peering versus hub-and-spoke Transit Gateway for multi-account architectures.",
        source: "AWS Official Docs",
        credibilityTier: "Tier 1: AWS Docs",
        stages: ["Young Pro"],
        tags: ["AWS", "Cloud"],
        trending: true,
        date: "11 Dec 2026",
        explainBullets: [
          "VPC Peering is non-transitive and best for 2–3 VPCs with low cost.",
          "Transit Gateway acts as a central hub for 5+ VPCs and on-prem VPN/Direct Connect.",
          "Exam questions often test transitive routing limits between peered VPCs.",
        ],
        explainSummary: "Directly supports your AWS Solutions Architect Associate Certification goal.",
      },
      {
        id: "feed-yp-2",
        type: "opportunity",
        title: "FinTech Backend Engineer Referrals Open in Pune & Bengaluru",
        summary: "3 mentors in CareerMitra Network work at Razorpay & Groww and are open to coffee chats this week.",
        source: "CareerMitra Network",
        credibilityTier: "Tier 2: Network Verified",
        stages: ["Young Pro"],
        tags: ["Backend", "Senior"],
        trending: true,
        date: "10 Dec 2026",
        explainBullets: [
          "Warm referrals convert 4x–6x better than cold job board applications.",
          "Highlight distributed systems & microservice migration experience.",
          "Book a 15-min coffee chat via the World → People tab.",
        ],
        explainSummary: "Matches your 'Transition to Senior Backend Engineer Role' goal.",
      },
      {
        id: "feed-yp-3",
        type: "trending_field",
        title: "RBI UPI Circle & Delegated Payments Architecture Explained",
        summary: "How NPCI and Indian banks enforce per-transaction limits and cryptographic consent for delegated UPI accounts.",
        source: "RBI & NPCI / IEEE",
        credibilityTier: "Tier 1: RBI / IEEE",
        stages: ["Young Pro", "Adult"],
        tags: ["FinTech", "Finance"],
        trending: true,
        date: "11 Dec 2026",
        explainBullets: [
          "Primary user sets monthly/per-txn caps for secondary family members.",
          "NPCI switches validate cryptographic consent tokens on every debit.",
          "Great system-design case study for backend engineers in India.",
        ],
        explainSummary: "Trending fintech architecture topic relevant to backend & finance goals.",
      },

      // Adult
      {
        id: "feed-ad-1",
        type: "article",
        title: "Direct Nifty 50 Index Funds vs Active Large-Cap Funds: 10-Year SPIVA India Data",
        summary: "Over 70% of active large-cap funds underperformed the S&P BSE 100 over 10 years after expense ratios.",
        source: "S&P SPIVA India / SEBI",
        credibilityTier: "Tier 1: SEBI / SPIVA",
        stages: ["Adult"],
        tags: ["Index Funds", "Home Downpayment"],
        trending: true,
        date: "11 Dec 2026",
        explainBullets: [
          "Over 10 years, ~70%+ active large-cap funds trailed the benchmark after fees.",
          "Switching from Regular (~1.2% TER) to Direct (~0.15% TER) saves ~1% annually.",
          "On a ₹25L home corpus, that 1% gap compounds to ~₹3.5L over a decade.",
        ],
        explainSummary: "Directly supports your Home Downpayment & Index Funds goals.",
      },
      {
        id: "feed-ad-2",
        type: "goal_nudge",
        title: "Advance Tax & ₹1.25L LTCG Harvesting Reminder",
        summary: "Review equity gains before 31 March to utilize the annual ₹1.25L tax-free LTCG limit for your Home Downpayment corpus.",
        source: "Income Tax India & RBI",
        credibilityTier: "Tier 1: Income Tax / RBI",
        stages: ["Adult"],
        tags: ["Tax", "Home Downpayment"],
        trending: true,
        date: "10 Dec 2026",
        explainBullets: [
          "Up to ₹1.25L of realized long-term equity gains per FY are tax-exempt.",
          "Selling and re-buying eligible units resets your cost basis higher.",
          "Check exit load and STCG vs LTCG holding period (>12 months) first.",
        ],
        explainSummary: "Protects post-tax returns on your 5-year Home Downpayment goal.",
      },
    ],

    savedItems: ["feed-stu-1", "sh-1"],
    upvotedIds: ["feed-stu-1", "feed-yp-1"],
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
    // Ignore quota errors in restricted environments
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

function computeGoalProgress(milestones, fallback = 0) {
  if (!milestones || milestones.length === 0) return fallback;
  const doneCount = milestones.filter((m) => m.done).length;
  return Math.round((doneCount / milestones.length) * 100);
}

export function addGoal({ title, category = "Learning", deadline = "2027-06-01", costTip = "", milestones = null, weeklySteps = null }) {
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
          { id: `${id}-w1`, title: `Week 1: Set up free toolkit & schedule`, done: false },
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
    deadline,
    progress: 0,
    status: "On track",
    linkedSection,
    costTip:
      costTip ||
      (category === "Learning"
        ? "Start with free NCERT, MIT OCW, or official docs before paid courses."
        : category === "Financial"
        ? "Automate a Direct-plan SIP on salary day to save ~1% expense ratio."
        : "Break into weekly 30-minute sprints to avoid burnout."),
    archived: false,
    completedAt: null,
    checkIns: [],
    milestones: defaultMilestones,
    weeklySteps: defaultWeekly,
  };

  let nextTopics = state.syllabusTopics;
  // Cross-page reactivity: Learning goal automatically creates a study topic in Learn!
  if (category === "Learning") {
    const newTopic = {
      id: `top-${Date.now()}`,
      title: cleanTitle,
      subject: `${stage} · Goal Study Plan`,
      stage,
      status: "Not Started",
      estimatedMinutes: 40,
      spacedRepetitionDue: false,
      lastReviewedAt: null,
      linkedGoalId: id,
      lessonSummary: `Auto-generated study module for your goal "${cleanTitle}". Mark In Progress as you study, ask doubts, and take a quick quiz to earn XP and advance your goal.`,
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
    const progress = computeGoalProgress(milestones, g.progress);
    return {
      ...g,
      milestones,
      progress,
      status: progress === 100 ? "Completed" : g.status === "Completed" ? "On track" : g.status,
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

export function toggleWeeklyStep(goalId, stepId) {
  let xpDelta = 0;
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
      completedAt: isComplete ? (g.completedAt || "2026-12-11") : null,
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
  const goals = state.goals.map((g) => {
    if (g.id !== goalId) return g;
    const entry = { date: "11 Dec 2026", note: clean };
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
  state = {
    ...state,
    goals: state.goals.map((g) =>
      g.id === goalId
        ? {
            ...g,
            archived: !g.archived,
            completedAt: !g.archived ? (g.completedAt || "11 Dec 2026") : g.completedAt,
          }
        : g
    ),
  };
  persistAndNotify();
}

export function addSyllabusTopic({ title, subject = "Custom Syllabus", estimatedMinutes = 60, analogy = "", keyPoints = [] }) {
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
    analogy: analogy || `Think of "${cleanTitle}" like a step-by-step recipe: master the inputs first, then trace how each rule transforms them.`,
    keyPoints: keyPoints.length
      ? keyPoints
      : [
          `Core definition & governing principle of ${cleanTitle}`,
          `1 worked numerical or real-world example`,
          `Common exam/interview pitfall to double-check`,
        ],
    lessonSummary: `Structured syllabus topic for "${cleanTitle}". Break this into core definitions, worked examples, and a 4-question self-check.`,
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
      analogy: i.analogy || `Think of "${i.title.trim()}" as a building block that connects directly to problem-solving.`,
      keyPoints: i.keyPoints || [
        `Core definition of ${i.title.trim()}`,
        `Key formula / pattern and boundary conditions`,
        `Practice 5 standard problems`,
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
      lastReviewedAt: "2026-12-11",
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
  const entry = {
    id: `q-${Date.now()}`,
    topicId,
    topicTitle: topic ? topic.title : "General Quiz",
    stage: state.lifeStage,
    score,
    total,
    date: "2026-12-11",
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
          lastReviewedAt: "2026-12-11",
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

export function addSearchHistory(query, format = "Explain simply") {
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

export function resetStore() {
  state = createInitialState();
  persistAndNotify();
}
