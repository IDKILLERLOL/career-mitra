import { readStorage, writeStorage } from "./storageClient";

const KEY = "tax_reminders";

function buildDefaultReminders(fyStartYear) {
  const y1 = fyStartYear;
  const y2 = fyStartYear + 1;
  return [
    { id: `tax-${y1}-1`, fy: `${y1}-${String(y2).slice(-2)}`, title: "Advance Tax — 1st Instalment (15%)", dueDate: `${y1}-06-15`, category: "Advance Tax", completed: false },
    { id: `tax-${y1}-2`, fy: `${y1}-${String(y2).slice(-2)}`, title: "ITR Filing Deadline (Non-Audit Individuals)", dueDate: `${y1}-07-31`, category: "ITR Filing", completed: false },
    { id: `tax-${y1}-3`, fy: `${y1}-${String(y2).slice(-2)}`, title: "Advance Tax — 2nd Instalment (45%)", dueDate: `${y1}-09-15`, category: "Advance Tax", completed: false },
    { id: `tax-${y1}-4`, fy: `${y1}-${String(y2).slice(-2)}`, title: "Advance Tax — 3rd Instalment (75%)", dueDate: `${y1}-12-15`, category: "Advance Tax", completed: false },
    { id: `tax-${y1}-5`, fy: `${y1}-${String(y2).slice(-2)}`, title: "Advance Tax — 4th Instalment (100%)", dueDate: `${y2}-03-15`, category: "Advance Tax", completed: false },
    { id: `tax-${y1}-6`, fy: `${y1}-${String(y2).slice(-2)}`, title: "Last Date for Tax-Saving Investments (80C/80D)", dueDate: `${y2}-03-31`, category: "Tax Planning", completed: false },
  ];
}

export function getTaxReminders(fyStartYear = 2026) {
  const fyKey = `${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`;
  const all = readStorage(KEY, {});
  if (!all[fyKey]) {
    all[fyKey] = buildDefaultReminders(fyStartYear);
    writeStorage(KEY, all);
  }
  return all[fyKey];
}

export function saveTaxReminders(fyStartYear, list) {
  const fyKey = `${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`;
  const all = readStorage(KEY, {});
  all[fyKey] = list;
  writeStorage(KEY, all);
  return list;
}

export function addTaxReminder(fyStartYear, reminder) {
  const list = getTaxReminders(fyStartYear);
  const fyKey = `${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`;
  const newItem = { ...reminder, fy: fyKey, completed: false, id: `tax-${Date.now()}` };
  return saveTaxReminders(fyStartYear, [...list, newItem]);
}

export function toggleTaxReminder(fyStartYear, id) {
  const list = getTaxReminders(fyStartYear);
  return saveTaxReminders(
    fyStartYear,
    list.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
  );
}

export function deleteTaxReminder(fyStartYear, id) {
  const list = getTaxReminders(fyStartYear);
  return saveTaxReminders(
    fyStartYear,
    list.filter((r) => r.id !== id)
  );
}
