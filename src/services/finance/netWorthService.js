import { readStorage, writeStorage } from "./storageClient";

const KEY = "net_worth";

export const ASSET_TYPES = ["Savings Account", "Cash", "Investments", "Property", "Other"];
export const LIABILITY_TYPES = ["Loans", "EMIs", "Credit Card Dues", "Other"];

const SEED_NET_WORTH = {
  assets: [
    { id: "nw-a1", name: "HDFC Savings Account", type: "Savings Account", amount: 142000 },
    { id: "nw-a2", name: "Nifty 50 Index SIP", type: "Investments", amount: 220000 },
  ],
  liabilities: [
    { id: "nw-l1", name: "Credit Card Due", type: "Credit Card Dues", amount: 20000 },
  ],
};

export function getNetWorthData() {
  const existing = readStorage(KEY, null);
  if (existing === null) {
    writeStorage(KEY, SEED_NET_WORTH);
    return SEED_NET_WORTH;
  }
  return existing;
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

export function calculateNetWorthTotals(data) {
  const totalAssets = (data.assets || []).reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
  const totalLiabilities = (data.liabilities || []).reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
  return {
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
  };
}
