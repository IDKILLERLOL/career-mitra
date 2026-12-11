import { readStorage, writeStorage } from "./storageClient";

const KEY = "goals";

const SEED_GOALS = [
  { id: "goal-1", name: "Emergency Fund", targetAmount: 150000, currentAmount: 95000, targetDate: "2027-03-31" },
  { id: "goal-2", name: "Laptop Upgrade", targetAmount: 80000, currentAmount: 35000, targetDate: "2027-06-30" },
];

export function getGoals() {
  const existing = readStorage(KEY, null);
  if (existing === null) {
    writeStorage(KEY, SEED_GOALS);
    return SEED_GOALS;
  }
  return existing;
}

export function saveGoals(list) {
  writeStorage(KEY, list);
  return list;
}

export function addGoal(goal) {
  const list = getGoals();
  const newGoal = {
    ...goal,
    targetAmount: Number(goal.targetAmount),
    currentAmount: Number(goal.currentAmount) || 0,
    id: `goal-${Date.now()}`,
  };
  return saveGoals([newGoal, ...list]);
}

export function updateGoal(id, updates) {
  const list = getGoals();
  return saveGoals(
    list.map((g) =>
      g.id === id
        ? {
            ...g,
            ...updates,
            targetAmount: Number(updates.targetAmount ?? g.targetAmount),
            currentAmount: Number(updates.currentAmount ?? g.currentAmount),
          }
        : g
    )
  );
}

export function deleteGoal(id) {
  const list = getGoals();
  return saveGoals(list.filter((g) => g.id !== id));
}

export function computeGoalMetrics(goal, monthlySavingsPace = 0, today = new Date()) {
  const target = Number(goal.targetAmount) || 0;
  const current = Number(goal.currentAmount) || 0;
  const remaining = Math.max(0, target - current);
  const progressPct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;

  const targetDateObj = new Date(`${goal.targetDate}T00:00:00`);
  const monthsLeft = Math.max(
    1,
    (targetDateObj.getFullYear() - today.getFullYear()) * 12 +
      (targetDateObj.getMonth() - today.getMonth())
  );

  const requiredMonthly = remaining > 0 ? Math.ceil(remaining / monthsLeft) : 0;

  let status = "on track";
  if (remaining === 0) {
    status = "ahead";
  } else if (monthlySavingsPace >= requiredMonthly * 1.1) {
    status = "ahead";
  } else if (monthlySavingsPace < requiredMonthly * 0.9) {
    status = "behind";
  }

  let estimatedCompletion = "Completed";
  if (remaining > 0) {
    if (monthlySavingsPace > 0) {
      const estMonths = Math.ceil(remaining / monthlySavingsPace);
      const estDate = new Date(today.getFullYear(), today.getMonth() + estMonths, 1);
      estimatedCompletion = estDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    } else {
      estimatedCompletion = "Increase monthly savings";
    }
  }

  return {
    remaining,
    progressPct,
    requiredMonthly,
    status,
    estimatedCompletion,
  };
}
