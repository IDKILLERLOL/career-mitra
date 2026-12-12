import { auth } from "../../lib/firebase";

export async function validateGoalStep({ goalTitle, goalCategory, pathTitle, step }) {
  try {
    if (!auth.currentUser) return null;
    const token = await auth.currentUser.getIdToken();
    const response = await fetch("/api/validate-goal-step", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ goalTitle, goalCategory, pathTitle, step }),
    });
    if (!response.ok) return null;
    return (await response.json()).validation || null;
  } catch {
    return null;
  }
}
