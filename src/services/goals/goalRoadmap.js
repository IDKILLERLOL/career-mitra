import { auth } from "../../lib/firebase";

export function fallbackRoadmap(title, category = "General") {
  const goal = title.trim();
  const lower = goal.toLowerCase();
  const learningGoal = category === "Learning";

  if (/\b(doctor|mbbs|medical|neet|physician|surgeon)\b/.test(lower)) {
    return {
      start: { title: "Start here", description: `Begin the mandatory medical qualification path for ${goal}.` },
      end: { title: `${goal} qualified`, description: `Complete MBBS, internship, and medical registration.` },
      paths: [
        {
          id: "med-mbbs",
          title: "NEET-UG -> MBBS Degree -> Internship & Registration",
          summary: "The mandatory medical route: clear NEET-UG, complete the 5.5-year MBBS degree (including 1-year internship), and register.",
          focus: "Official medical degree & licensing pathway.",
          requiresLearning: true,
          difficulty: "hard",
          steps: [
            { id: "neet-prep", title: "Clear NEET-UG (Physics, Chemistry, Biology)", description: "Master NCERT Class 11–12 PCB and qualify in NEET-UG.", difficulty: "hard", estimatedDays: 90, requiresLearning: true, isCritical: true, successCheck: "Qualify NEET-UG cutoff for MBBS admission." },
            { id: "mbbs-degree", title: "Complete 4.5-year MBBS Degree + 1-year Internship", description: "Finish pre-clinical, para-clinical, clinical rotations, and compulsory rotating medical internship.", difficulty: "hard", estimatedDays: 180, requiresLearning: true, isCritical: true, successCheck: "Pass all MBBS professional exams and complete internship." },
            { id: "med-reg", title: "Obtain State/National Medical Council Registration", description: "Register as a licensed medical practitioner (MBBS).", difficulty: "medium", estimatedDays: 14, requiresLearning: false, isCritical: true, successCheck: "Receive permanent medical registration number." },
          ],
        },
      ],
    };
  }

  if (/\b(engineer|engineering|b\.?tech|jee|cet|diploma)\b/.test(lower)) {
    return {
      start: { title: "Start here", description: `Choose your entry route into engineering based on your current class/qualification.` },
      end: { title: `${goal} achieved`, description: `Secure admission or complete your engineering qualification.` },
      paths: [
        {
          id: "eng-jee-cet",
          title: "Entrance Exam Route (JEE Main / State CET -> B.Tech)",
          summary: "Prepare for JEE Main/Advanced or state CETs (MHT-CET, KCET, WBJEE) for 4-year B.Tech/B.E. admission.",
          focus: "Direct 4-year degree via national or state engineering entrance exams.",
          requiresLearning: true,
          difficulty: "hard",
          steps: [
            { id: "pcm", title: "Master Class 11–12 PCM NCERT & core concepts", description: "Cover Physics, Chemistry, and Mathematics fundamentals.", difficulty: "medium", estimatedDays: 60, requiresLearning: true, successCheck: "Score 70%+ on chapter-wise PCM mock tests." },
            { id: "pyq", title: "Solve 10 years of JEE / State CET PYQs", description: "Practice timed previous-year papers and analyze weak chapters.", difficulty: "hard", estimatedDays: 45, requiresLearning: true, successCheck: "Complete 10 full-length timed mock papers." },
            { id: "counselling", title: "Apply for JoSAA / State CET counselling", description: "Submit rank, lock college/branch preferences, and verify documents.", difficulty: "easy", estimatedDays: 14, requiresLearning: false, successCheck: "Lock branch & college allotment." },
          ],
        },
        {
          id: "eng-diploma",
          title: "Polytechnic Diploma -> Lateral Entry B.Tech",
          summary: "Complete a 3-year Polytechnic Diploma in your branch and enter directly into 2nd-year B.Tech.",
          focus: "Hands-on vocational route without JEE/CET pressure.",
          requiresLearning: true,
          difficulty: "medium",
          steps: [
            { id: "diploma-adm", title: "Enroll in AICTE-approved Polytechnic Diploma", description: "Apply via state polytechnic entrance or 10th/12th merit.", difficulty: "easy", estimatedDays: 14, requiresLearning: false, successCheck: "Secure admission in your chosen engineering branch." },
            { id: "diploma-labs", title: "Complete core branch labs & mini-projects", description: "Build practical workshop/coding skills across 6 semesters.", difficulty: "medium", estimatedDays: 90, requiresLearning: true, successCheck: "Maintain 75%+ aggregate in diploma coursework." },
            { id: "lateral", title: "Apply for Lateral Entry (LEET / DSE) to 2nd-year B.Tech", description: "Clear state lateral-entry counselling to join B.Tech directly in semester 3.", difficulty: "medium", estimatedDays: 21, requiresLearning: false, successCheck: "Receive 2nd-year B.Tech lateral entry allotment." },
          ],
        },
      ],
    };
  }

  if (/\b(array|arrays|dsa|data structure|coding|python|javascript|java|c\+\+)\b/.test(lower)) {
    return {
      start: { title: "Start here", description: `Set up your coding environment and review memory/indexing basics for ${goal}.` },
      end: { title: `${goal} mastered`, description: `Solve timed problems and explain time/space complexity for ${goal}.` },
      paths: [
        {
          id: "arrays-mastery",
          title: `${goal}: Core Concepts to Timed Practice`,
          summary: `Master indexing, traversal, two-pointer/sliding-window patterns, and solve 15+ problems.`,
          focus: `Structured concept-to-practice route for ${goal}.`,
          requiresLearning: true,
          difficulty: "medium",
          steps: [
            { id: "basics", title: "Understand memory layout & O(1) indexing", description: "Learn how contiguous memory works, zero-based indexing, and traversal time complexities.", difficulty: "easy", estimatedDays: 2, requiresLearning: true, successCheck: "Pass a 5-question quiz on array indexing and Big-O complexity." },
            { id: "patterns", title: "Practice two-pointer & prefix-sum patterns", description: "Implement reverse, rotate, subarray sum, and duplicate-removal problems in your chosen language.", difficulty: "medium", estimatedDays: 5, requiresLearning: true, successCheck: "Solve 8 easy/medium array problems without looking at solutions." },
            { id: "timed", title: "Complete a timed 3-problem array sprint", description: "Solve 3 unseen array problems in 45 minutes and analyze edge cases (empty, single-element, negative).", difficulty: "hard", estimatedDays: 3, requiresLearning: false, successCheck: "Pass all test cases on 3 timed problems." },
          ],
        },
      ],
    };
  }

  const fallbackPaths = [
  {
    id: "goal-build",
    title: `${goal}: Step-by-Step Execution`,
    summary: `Break ${goal} into concrete, measurable milestones and validate each one.`,
    focus: `A focused execution route for ${goal}.`,
    requiresLearning: learningGoal,
    difficulty: "medium",
    steps: [
      { id: "define", title: `Scope ${goal} requirements & baseline`, description: `List the exact deliverables, tools, and target metric needed for ${goal}.`, difficulty: "easy", estimatedDays: 2, requiresLearning: false, successCheck: `Write down your measurable target and baseline for ${goal}.` },
      { id: "execute", title: `Complete core ${goal} work`, description: `Execute the primary study, build, or action blocks for ${goal} and log your output.`, difficulty: "medium", estimatedDays: 14, requiresLearning: learningGoal, successCheck: `Submit proof of completing the core ${goal} deliverable.` },
      { id: "review", title: `Verify ${goal} against target metric`, description: `Test or review your finished ${goal} work against the target metric and close any gaps.`, difficulty: "medium", estimatedDays: 7, requiresLearning: learningGoal, successCheck: `Pass final verification for ${goal}.` },
    ],
  },
  ];
  return {
    start: { title: "Start here", description: `Clarify what “${goal}” means in measurable terms.` },
    end: { title: `${goal} verified`, description: `Reach the ${goal} result and submit evidence for verification.` },
    paths: fallbackPaths,
  };
}

export async function generateGoalRoadmap({ title, category, deadline, stage }) {
  const fallback = fallbackRoadmap(title, category);
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return fallback;
    const token = await currentUser.getIdToken();
    const response = await fetch("/api/goal-ai?action=roadmap", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title, category, deadline, stage }),
    });
    if (!response.ok) return fallback;
    const data = await response.json();
    return data.roadmap || fallback;
  } catch {
    return fallback;
  }
}
