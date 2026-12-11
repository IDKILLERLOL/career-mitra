import { readStorage, writeStorage } from "./storageClient";
import { autoCategorize, getMonthKey } from "./financeConstants";

const KEY = "transactions";

const SEED_TRANSACTIONS = [
  { id: "tx-1", type: "income", amount: 65000, description: "Monthly Salary", category: "Salary", date: "2026-12-01" },
  { id: "tx-2", type: "expense", amount: 11000, description: "House Rent", category: "Rent", date: "2026-12-02" },
  { id: "tx-3", type: "expense", amount: 1240, description: "FreshMart Groceries", category: "Food", date: "2026-12-06" },
  { id: "tx-4", type: "expense", amount: 999, description: "Airtel Broadband Bill", category: "Utilities", date: "2026-12-08" },
  { id: "tx-5", type: "expense", amount: 500, description: "Metro Card Recharge", category: "Transport", date: "2026-12-10" },
];

export function getTransactions() {
  const existing = readStorage(KEY, null);
  if (existing === null) {
    writeStorage(KEY, SEED_TRANSACTIONS);
    return SEED_TRANSACTIONS;
  }
  return existing;
}

export function saveTransactions(list) {
  writeStorage(KEY, list);
  return list;
}

export function addTransaction(tx) {
  const list = getTransactions();
  const newTx = {
    ...tx,
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  };
  return saveTransactions([newTx, ...list]);
}

export function updateTransaction(id, updates) {
  const list = getTransactions();
  return saveTransactions(list.map((t) => (t.id === id ? { ...t, ...updates } : t)));
}

export function deleteTransaction(id) {
  const list = getTransactions();
  return saveTransactions(list.filter((t) => t.id !== id));
}

export function isDuplicateTransaction(candidate, existingList) {
  const normDesc = String(candidate.description || "").trim().toLowerCase();
  const normAmount = Number(candidate.amount);
  const normDate = String(candidate.date || "").trim();
  return existingList.some(
    (item) =>
      String(item.description || "").trim().toLowerCase() === normDesc &&
      Number(item.amount) === normAmount &&
      String(item.date || "").trim() === normDate
  );
}

export function importTransactionsBulk(items) {
  const list = getTransactions();
  const uniqueNew = [];
  for (const item of items) {
    if (!isDuplicateTransaction(item, [...list, ...uniqueNew])) {
      uniqueNew.push({
        ...item,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      });
    }
  }
  return saveTransactions([...uniqueNew, ...list]);
}

export function parseCsvText(csvText) {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { headers: [], rows: [] };

  const parseLine = (line) => {
    const result = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseLine(lines[0]);
  const rows = lines.slice(1).map(parseLine);
  return { headers, rows };
}

export function mapCsvRowsToTransactions(rows, mapping, existingList) {
  return rows
    .map((row) => {
      const rawDate = row[mapping.date] || "";
      const rawDesc = row[mapping.description] || "Imported transaction";
      const rawAmount = String(row[mapping.amount] || "0").replace(/[₹,\s]/g, "");
      const parsedAmount = Math.abs(Number(rawAmount));
      const rawType = mapping.type !== -1 ? String(row[mapping.type] || "").toLowerCase() : "";
      const type =
        rawType.includes("credit") || rawType.includes("income") || Number(rawAmount) > 0 && rawType === ""
          ? rawType.includes("credit") || rawType.includes("income")
            ? "income"
            : "expense"
          : "expense";

      const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? rawDate
        : new Date().toISOString().slice(0, 10);

      const tx = {
        date: normalizedDate,
        description: rawDesc,
        amount: Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 0,
        type,
        category: autoCategorize(rawDesc, type),
      };
      return {
        ...tx,
        isDuplicate: isDuplicateTransaction(tx, existingList),
      };
    })
    .filter((tx) => tx.amount > 0);
}

export function calculateMonthlySummary(transactions, monthKey) {
  let income = 0;
  let expense = 0;
  const byCategory = {};

  for (const tx of transactions) {
    if (monthKey && getMonthKey(tx.date) !== monthKey) continue;
    const amt = Number(tx.amount) || 0;
    if (tx.type === "income") {
      income += amt;
    } else {
      expense += amt;
      const cat = tx.category || "Other";
      byCategory[cat] = (byCategory[cat] || 0) + amt;
    }
  }

  const savings = income - expense;
  const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;

  return { income, expense, savings, savingsRate, byCategory };
}
