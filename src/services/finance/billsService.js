import { readStorage, writeStorage } from "./storageClient";

const KEY = "bills";

export const BILL_FREQUENCIES = ["one-time", "weekly", "monthly", "quarterly", "yearly"];

const SEED_BILLS = [
  { id: "bill-1", name: "House Rent", amount: 11000, category: "Rent", dueDate: "2026-12-05", frequency: "monthly", paid: true },
  { id: "bill-2", name: "Airtel Broadband", amount: 999, category: "Utilities", dueDate: "2026-12-15", frequency: "monthly", paid: false },
  { id: "bill-3", name: "Spotify Premium", amount: 119, category: "Subscriptions", dueDate: "2026-12-18", frequency: "monthly", paid: false },
];

export function getBills() {
  const existing = readStorage(KEY, null);
  if (existing === null) {
    writeStorage(KEY, SEED_BILLS);
    return SEED_BILLS;
  }
  return existing;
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
