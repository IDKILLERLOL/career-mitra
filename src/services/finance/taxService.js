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

export function getFyAnnualIncome(transactions = [], salaries = [], fyStartYear = 2026) {
  const startDate = `${fyStartYear}-04-01`;
  const endDate = `${fyStartYear + 1}-03-31`;
  const inFy = (dateStr) => Boolean(dateStr && dateStr >= startDate && dateStr <= endDate);

  const txIds = new Set(transactions.map((t) => t.id));
  const txIncome = transactions.reduce((sum, t) => {
    if (t.type !== "income" || !inFy(t.date)) return sum;
    return sum + (Number(t.amount) || 0);
  }, 0);
  const unlinkedSalary = salaries.reduce((sum, s) => {
    if ((s.txId && txIds.has(s.txId)) || !inFy(s.date)) return sum;
    return sum + (Number(s.amount) || 0);
  }, 0);
  return txIncome + unlinkedSalary;
}

export function estimateIndianTax({
  annualIncome = 0,
  regime = "new",
  deductions80C = 0,
  otherDeductions = 0,
}) {
  const gross = Math.max(0, Number(annualIncome) || 0);
  const standardDeduction = regime === "new" ? 75000 : 50000;
  const extraDeductions =
    regime === "old"
      ? Math.min(150000, Math.max(0, Number(deductions80C) || 0)) + Math.max(0, Number(otherDeductions) || 0)
      : 0;
  const totalDeductions = Math.min(gross, standardDeduction + extraDeductions);
  const taxableIncome = Math.max(0, gross - totalDeductions);

  let baseTax = 0;
  if (regime === "new") {
    const slabs = [
      [400000, 0],
      [400000, 0.05],
      [400000, 0.1],
      [400000, 0.15],
      [400000, 0.2],
      [400000, 0.25],
      [Infinity, 0.3],
    ];
    let rem = taxableIncome;
    for (const [span, rate] of slabs) {
      if (rem <= 0) break;
      const chunk = Math.min(rem, span);
      baseTax += chunk * rate;
      rem -= chunk;
    }
    if (taxableIncome <= 1200000) baseTax = 0;
  } else {
    const slabs = [
      [250000, 0],
      [250000, 0.05],
      [500000, 0.2],
      [Infinity, 0.3],
    ];
    let rem = taxableIncome;
    for (const [span, rate] of slabs) {
      if (rem <= 0) break;
      const chunk = Math.min(rem, span);
      baseTax += chunk * rate;
      rem -= chunk;
    }
    if (taxableIncome <= 500000) baseTax = 0;
  }

  const cess = Math.round(baseTax * 0.04);
  const totalTax = Math.round(baseTax) + cess;
  return {
    gross,
    totalDeductions,
    taxableIncome,
    baseTax: Math.round(baseTax),
    cess,
    totalTax,
  };
}
