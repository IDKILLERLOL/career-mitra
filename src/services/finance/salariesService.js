import { readStorage, writeStorage } from "./storageClient";

const KEY = "salaries";

export function getSalaries() {
  return readStorage(KEY, []);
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
