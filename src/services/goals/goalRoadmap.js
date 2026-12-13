import { auth } from "../../lib/firebase";

export function fallbackRoadmap(title, category = "General") {
  const goal = title.trim();
  const lower = goal.toLowerCase();
  const learningGoal = category === "Learning";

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
