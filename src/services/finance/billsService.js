import { readStorage, writeStorage } from "./storageClient";

const KEY = "bills";

export const BILL_FREQUENCIES = ["one-time", "weekly", "monthly", "quarterly", "yearly"];

export function getBills() {
  return readStorage(KEY, []);
}

export function saveBills(list) {
  writeStorage(KEY, list);
  return list;
}

export function addBill(bill) {
  const list = getBills();
  const newBill = {
    ...bill,
    paid: Boolean(bill.paid),
    id: `bill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  };
  return saveBills([newBill, ...list]);
}

export function updateBill(id, updates) {
  const list = getBills();
  return saveBills(list.map((b) => (b.id === id ? { ...b, ...updates } : b)));
}

export function deleteBill(id) {
  const list = getBills();
  return saveBills(list.filter((b) => b.id !== id));
}

export function getBillStatus(bill, todayStr = new Date().toISOString().slice(0, 10)) {
  if (bill.paid) return "paid";
  if (!bill.dueDate) return "upcoming";
  if (bill.dueDate < todayStr) return "overdue";
  return "upcoming";
}

export function advanceBillDueDate(dueDate, frequency) {
  if (!dueDate || frequency === "one-time") return dueDate;
  const d = new Date(`${dueDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dueDate;
  if (frequency === "weekly") d.setDate(d.getDate() + 7);
  else if (frequency === "monthly") d.setMonth(d.getMonth() + 1);
  else if (frequency === "quarterly") d.setMonth(d.getMonth() + 3);
  else if (frequency === "yearly") d.setFullYear(d.getFullYear() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
