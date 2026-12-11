import { readStorage, writeStorage } from "./storageClient";

const KEY = "budgets";

export function getBudgets() {
  return readStorage(KEY, []);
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
