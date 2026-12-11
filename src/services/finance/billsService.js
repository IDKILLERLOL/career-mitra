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
