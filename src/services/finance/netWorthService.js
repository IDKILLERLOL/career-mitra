import { readStorage, writeStorage } from "./storageClient";

const KEY = "net_worth";

export const ASSET_TYPES = ["Savings Account", "Cash", "Investments", "Property", "Other"];
export const LIABILITY_TYPES = ["Loans", "EMIs", "Credit Card Dues", "Other"];

export function getNetWorthData() {
  return readStorage(KEY, { assets: [], liabilities: [] });
}

export function saveNetWorthData(data) {
  writeStorage(KEY, data);
  return data;
}

export function addNetWorthEntry(kind, entry) {
  const data = getNetWorthData();
  const newItem = { ...entry, amount: Number(entry.amount), id: `nw-${Date.now()}` };
  const updated = {
    ...data,
    [kind]: [newItem, ...(data[kind] || [])],
  };
  return saveNetWorthData(updated);
}

export function updateNetWorthEntry(kind, id, updates) {
  const data = getNetWorthData();
  const updated = {
    ...data,
    [kind]: (data[kind] || []).map((item) =>
      item.id === id ? { ...item, ...updates, amount: Number(updates.amount) } : item
    ),
  };
  return saveNetWorthData(updated);
}

export function deleteNetWorthEntry(kind, id) {
  const data = getNetWorthData();
  const updated = {
    ...data,
    [kind]: (data[kind] || []).filter((item) => item.id !== id),
  };
  return saveNetWorthData(updated);
}

export function toggleAssetCashflowSync(id) {
  const data = getNetWorthData();
  const updated = {
    ...data,
    assets: (data.assets || []).map((a) => ({
      ...a,
      autoSyncCashflow: a.id === id ? !a.autoSyncCashflow : false,
    })),
  };
  return saveNetWorthData(updated);
}

export function adjustSyncedAssetBalance(delta) {
  if (!Number.isFinite(delta) || delta === 0) return getNetWorthData();
  const data = getNetWorthData();
  const assets = data.assets || [];
  if (!assets.some((a) => a.autoSyncCashflow)) return data;
  const updated = {
    ...data,
    assets: assets.map((a) =>
      a.autoSyncCashflow ? { ...a, amount: (Number(a.amount) || 0) + delta } : a
    ),
  };
  return saveNetWorthData(updated);
}

export function calculateNetWorthTotals(data, unpaidBills = []) {
  const totalAssets = (data.assets || []).reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
  const manualLiabilities = (data.liabilities || []).reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
  const unpaidBillsTotal = (unpaidBills || [])
    .filter((b) => !b.paid)
    .reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
  const totalLiabilities = manualLiabilities + unpaidBillsTotal;
  return {
    totalAssets,
    manualLiabilities,
    unpaidBillsTotal,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
  };
}
