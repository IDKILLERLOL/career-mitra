import React, { useState } from "react";
import { TRANSACTION_CATEGORIES, formatINR } from "../../services/finance/financeConstants";

export default function BudgetsSection({ budgets, spendingByCategory, onUpsert, onDelete }) {
  const [category, setCategory] = useState("Food");
  const [limit, setLimit] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const num = Number(limit);
    if (!Number.isFinite(num) || num <= 0) {
      setError("Budget limit must be a positive number.");
      return;
    }
    onUpsert({ category, limit: num });
    setLimit("");
  };

  return (
    <div className="flex flex-col gap-2xl">
      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <h2 className="font-headline text-headline-md text-light-text">Set category budget</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-md items-end">
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            >
              {TRANSACTION_CATEGORIES.filter((c) => c !== "Salary").map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Monthly Limit (₹)</label>
            <input
              type="number"
              min="1"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              placeholder="8000"
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-mono text-mono-md"
            />
          </div>
          <button
            type="submit"
            className="min-h-5xl px-xl py-sm rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
          >
            Save budget
          </button>
        </form>
        {error && <p className="font-label text-label-sm text-danger">{error}</p>}
      </section>

      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <h2 className="font-headline text-headline-md text-light-text">Budget utilisation</h2>
        {budgets.length === 0 ? (
          <p className="font-body text-body-md text-light-text-muted">No budgets configured yet.</p>
        ) : (
          <div className="flex flex-col gap-lg">
            {budgets.map((b) => {
              const spent = spendingByCategory[b.category] || 0;
              const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
              const isOver = pct > 100;
              const isWarn = !isOver && pct >= 80;
              const barColor = isOver ? "bg-danger" : isWarn ? "bg-warning" : "bg-light-primary";

              return (
                <div key={b.id} className="flex flex-col gap-xs">
                  <div className="flex justify-between items-center gap-md">
                    <span className="font-body text-body-lg text-light-text">{b.category}</span>
                    <div className="flex items-center gap-md">
                      <span className="font-mono text-mono-md text-light-text tabular-nums">
                        {formatINR(spent)} / {formatINR(b.limit)} ({pct}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => onDelete(b.id)}
                        className="p-xs rounded-sm text-light-text-muted hover:text-danger"
                        aria-label={`Delete ${b.category} budget`}
                      >
                        <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">delete</span>
                      </button>
                    </div>
                  </div>
                  <div className="w-full h-sm rounded-full bg-light-surface-2 overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                  {isOver ? (
                    <span className="font-label text-label-sm text-danger">
                      Overspent by {formatINR(spent - b.limit)}
                    </span>
                  ) : isWarn ? (
                    <span className="font-label text-label-sm text-warning">
                      Approaching limit ({pct}% used · {formatINR(b.limit - spent)} remaining)
                    </span>
                  ) : (
                    <span className="font-label text-label-sm text-light-text-muted">
                      {formatINR(b.limit - spent)} remaining
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
