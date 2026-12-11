import { readStorage, writeStorage } from "./storageClient";

const KEY = "salaries";

const SEED_SALARIES = [
  { id: "sal-1", amount: 65000, date: "2026-12-01", description: "December Salary" },
  { id: "sal-2", amount: 65000, date: "2026-11-01", description: "November Salary" },
];

export function getSalaries() {
  const existing = readStorage(KEY, null);
  if (existing === null) {
    writeStorage(KEY, SEED_SALARIES);
    return SEED_SALARIES;
  }
  return existing;
}

export function saveSalaries(list) {
  writeStorage(KEY, list);
  return list;
}

export function addSalary(entry) {
  const list = getSalaries();
  const newEntry = {
    ...entry,
    amount: Number(entry.amount),
    id: `sal-${Date.now()}`,
  };
  return saveSalaries([newEntry, ...list]);
}

export function deleteSalary(id) {
  const list = getSalaries();
  return saveSalaries(list.filter((s) => s.id !== id));
}
