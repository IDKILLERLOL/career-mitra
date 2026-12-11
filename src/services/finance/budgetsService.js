import { readStorage, writeStorage } from "./storageClient";

const KEY = "budgets";

const SEED_BUDGETS = [
  { id: "bud-1", category: "Rent", limit: 12000 },
  { id: "bud-2", category: "Food", limit: 8000 },
  { id: "bud-3", category: "Transport", limit: 4000 },
  { id: "bud-4", category: "Utilities", limit: 3000 },
];

export function getBudgets() {
  const existing = readStorage(KEY, null);
  if (existing === null) {
    writeStorage(KEY, SEED_BUDGETS);
    return SEED_BUDGETS;
  }
  return existing;
}

export function saveBudgets(list) {
  writeStorage(KEY, list);
  return list;
}

export function upsertBudget(budget) {
  const list = getBudgets();
  const existing = list.find((b) => b.id === budget.id || b.category === budget.category);
  if (existing) {
    return saveBudgets(
      list.map((b) =>
        b.id === existing.id ? { ...b, category: budget.category, limit: Number(budget.limit) } : b
      )
    );
  }
  const newBudget = {
    id: `bud-${Date.now()}`,
    category: budget.category,
    limit: Number(budget.limit),
  };
  return saveBudgets([...list, newBudget]);
}

export function deleteBudget(id) {
  const list = getBudgets();
  return saveBudgets(list.filter((b) => b.id !== id));
}
