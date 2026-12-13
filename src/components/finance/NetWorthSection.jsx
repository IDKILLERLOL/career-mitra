import React, { useState } from "react";
import { ASSET_TYPES, LIABILITY_TYPES } from "../../services/finance/netWorthService";
import { formatINR } from "../../services/finance/financeConstants";

export default function NetWorthSection({ data, totals, onAdd, onDelete, onToggleCashflowSync }) {
  const [kind, setKind] = useState("assets");
  const [name, setName] = useState("");
  const [type, setType] = useState("Savings Account");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  const typeOptions = kind === "assets" ? ASSET_TYPES : LIABILITY_TYPES;
  const totalSum = Math.max(1, totals.totalAssets + totals.totalLiabilities);
  const assetsPct = Math.round((totals.totalAssets / totalSum) * 100);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const num = Number(amount);
    if (!name.trim() || !Number.isFinite(num) || num <= 0) {
      setError("Enter a valid name and positive amount.");
      return;
    }
    onAdd(kind, { name: name.trim(), type, amount: num });
    setName("");
    setAmount("");
  };

  return (
    <div className="flex flex-col gap-2xl">
      <section className="grid grid-cols-1 md:grid-cols-3 gap-lg">
        <article className="bg-light-surface border border-light-border rounded-md p-xl shadow-sm">
          <p className="font-label text-label-md text-light-text-muted">Total Assets</p>
          <p className="font-display text-display-lg text-success tabular-nums">{formatINR(totals.totalAssets)}</p>
        </article>
        <article className="bg-light-surface border border-light-border rounded-md p-xl shadow-sm">
          <p className="font-label text-label-md text-light-text-muted">Total Liabilities</p>
          <p className="font-display text-display-lg text-danger tabular-nums">{formatINR(totals.totalLiabilities)}</p>
        </article>
        <article className="bg-light-surface border border-light-border rounded-md p-xl shadow-sm">
          <p className="font-label text-label-md text-light-text-muted">Net Worth</p>
          <p className="font-display text-display-lg text-light-primary tabular-nums">{formatINR(totals.netWorth)}</p>
        </article>
      </section>

      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-md shadow-sm">
        <h2 className="font-headline text-headline-md text-light-text">Assets vs Liabilities</h2>
        <div className="w-full h-lg rounded-full bg-light-surface-2 overflow-hidden flex">
          <div className="h-full bg-success" style={{ width: `${assetsPct}%` }} />
          <div className="h-full bg-danger" style={{ width: `${100 - assetsPct}%` }} />
        </div>
      </section>

      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <h2 className="font-headline text-headline-md text-light-text">Add Asset or Liability</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-5 gap-md items-end">
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Kind</label>
            <select
              value={kind}
              onChange={(e) => {
                const next = e.target.value;
                setKind(next);
                setType(next === "assets" ? ASSET_TYPES[0] : LIABILITY_TYPES[0]);
              }}
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            >
              <option value="assets">Asset</option>
              <option value="liabilities">Liability</option>
            </select>
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Category</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            >
              {typeOptions.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. PPF Account"
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Amount (₹)</label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="50000"
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-mono text-mono-md"
            />
          </div>
          <button
            type="submit"
            className="min-h-5xl px-xl py-sm rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
          >
            Add entry
          </button>
        </form>
        {error && <p className="font-label text-label-sm text-danger">{error}</p>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-xl pt-md">
          <div>
            <h3 className="font-headline text-headline-sm text-light-text mb-sm">Assets</h3>
            <div className="divide-y divide-light-border">
              {(data.assets || []).map((a) => {
                const isLiquid = a.type === "Savings Account" || a.type === "Cash";
                return (
                  <div key={a.id} className="py-sm flex items-center justify-between gap-sm">
                    <div>
                      <p className="font-body text-body-md text-light-text">{a.name}</p>
                      <p className="font-label text-label-sm text-light-text-muted">
                        {a.type}
                        {a.autoSyncCashflow ? " · Synced with transactions" : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-sm">
                      {isLiquid && onToggleCashflowSync && (
                        <button
                          type="button"
                          onClick={() => onToggleCashflowSync(a.id)}
                          className={`px-sm py-xs rounded-sm border font-label text-label-sm ${
                            a.autoSyncCashflow
                              ? "border-[color:var(--primary)] bg-light-primary-soft text-light-on-primary-soft"
                              : "border-light-border text-light-text-muted hover:text-light-text"
                          }`}
                        >
                          {a.autoSyncCashflow ? "Synced" : "Sync cashflow"}
                        </button>
                      )}
                      <span className="font-mono text-mono-md text-success tabular-nums">{formatINR(a.amount)}</span>
                      <button type="button" onClick={() => onDelete("assets", a.id)} className="p-xs text-light-text-muted hover:text-danger" aria-label={`Delete ${a.name}`}>
                        <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div>
            <h3 className="font-headline text-headline-sm text-light-text mb-sm">Liabilities</h3>
            <div className="divide-y divide-light-border">
              {totals.unpaidBillsTotal > 0 && (
                <div className="py-sm flex items-center justify-between">
                  <div>
                    <p className="font-body text-body-md text-light-text">Unpaid &amp; upcoming bills</p>
                    <p className="font-label text-label-sm text-light-text-muted">Auto-linked from Bills</p>
                  </div>
                  <span className="font-mono text-mono-md text-danger tabular-nums">
                    {formatINR(totals.unpaidBillsTotal)}
                  </span>
                </div>
              )}
              {(data.liabilities || []).map((l) => (
                <div key={l.id} className="py-sm flex items-center justify-between">
                  <div>
                    <p className="font-body text-body-md text-light-text">{l.name}</p>
                    <p className="font-label text-label-sm text-light-text-muted">{l.type}</p>
                  </div>
                  <div className="flex items-center gap-sm">
                    <span className="font-mono text-mono-md text-danger tabular-nums">{formatINR(l.amount)}</span>
                    <button type="button" onClick={() => onDelete("liabilities", l.id)} className="p-xs text-light-text-muted hover:text-danger" aria-label={`Delete ${l.name}`}>
                      <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
