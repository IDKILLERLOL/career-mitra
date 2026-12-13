import { auth } from "../../lib/firebase";

export function fallbackRoadmap(title, category = "General") {
  const goal = title.trim();
  const learningGoal = category === "Learning";
  const fallbackPaths = [
  {
    id: "goal-build",
    title: `${goal}: build and measure`,
    summary: `Create a concrete ${goal} result through targeted work and a measurable checkpoint.`,
    focus: `A goal-specific build route for ${goal}.`,
    requiresLearning: learningGoal,
    difficulty: "medium",
    steps: [
      { id: "define", title: `Set the ${goal} target`, description: `Write the exact ${goal} outcome, metric, and evidence you will submit.`, difficulty: "easy", estimatedDays: 2, requiresLearning: false },
      { id: "build", title: `Build ${goal}`, description: `Complete focused work that directly produces the ${goal} deliverable and record each result.`, difficulty: "medium", estimatedDays: 14, requiresLearning: learningGoal },
      { id: "review", title: `Check ${goal} against the target`, description: `Compare the finished ${goal} result with the target metric and fix the largest gap.`, difficulty: "medium", estimatedDays: 7, requiresLearning: learningGoal },
    ],
  },
  {
    id: "goal-guided",
    title: `${goal}: guided proof route`,
    summary: `Use targeted guidance, feedback, and a real-world checkpoint for ${goal}.`,
    focus: `A feedback-led route for completing ${goal}.`,
    requiresLearning: learningGoal,
    difficulty: "easy",
    steps: [
      { id: "choose", title: `Find feedback for ${goal}`, description: `Choose a mentor, course, opportunity, or reviewer who can assess the ${goal} result.`, difficulty: "easy", estimatedDays: 3, requiresLearning: learningGoal },
      { id: "iterate", title: `Iterate on ${goal}`, description: `Use feedback to improve the ${goal} deliverable and capture before-and-after evidence.`, difficulty: "medium", estimatedDays: 21, requiresLearning: learningGoal },
      { id: "prove", title: `Submit proof of ${goal}`, description: `Present the completed ${goal} result against its target metric for verification.`, difficulty: "hard", estimatedDays: 7, requiresLearning: false },
    ],
  },
  ];
  return {
    start: { title: "Start here", description: `Clarify what “${goal}” means in measurable terms.` },
    end: { title: `${goal} verified`, description: `Reach the ${goal} result and submit evidence for verification.` },
    paths: [fallbackPaths[0]],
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
