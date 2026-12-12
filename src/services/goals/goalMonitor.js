import { auth } from "../../lib/firebase";

export async function monitorGoalProgress(goal) {
  try {
    if (!auth.currentUser) return null;
    const token = await auth.currentUser.getIdToken();
    const response = await fetch("/api/goal-ai?action=monitor", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        goalId: goal.id,
        title: goal.title,
        category: goal.category,
        progress: goal.progress,
        deadline: goal.deadline,
        roadmap: goal.roadmap,
      }),
    });
    if (!response.ok) return null;
    return (await response.json()).monitor || null;
  } catch {
    return null;
  }
}
