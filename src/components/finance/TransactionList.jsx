import React, { useMemo, useState } from "react";
import {
  TRANSACTION_CATEGORIES,
  formatDateLabel,
  formatINR,
} from "../../services/finance/financeConstants";

export default function TransactionList({
  transactions,
  onEdit,
  onDelete,
  title = "Transactions",
  showFilters = false,
  limit = null,
}) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (categoryFilter !== "all" && tx.category !== categoryFilter) return false;
      if (q && !tx.description.toLowerCase().includes(q) && !tx.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    return limit ? list.slice(0, limit) : list;
  }, [transactions, search, typeFilter, categoryFilter, limit]);

  return (
    <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-md">
        <h2 className="font-headline text-headline-md text-light-text">{title}</h2>
        {showFilters && (
          <div className="flex flex-wrap items-center gap-sm">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description..."
              className="rounded-sm border border-light-border bg-light-surface px-md py-xs font-body text-body-md text-light-text"
            />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by type"
              className="rounded-sm border border-light-border bg-light-surface px-md py-xs font-body text-body-md text-light-text"
            >
              <option value="all">All types</option>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
              <option value="transfer">Transfer</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="rounded-sm border border-light-border bg-light-surface px-md py-xs font-body text-body-md text-light-text"
            >
              <option value="all">All categories</option>
              {TRANSACTION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-xl text-center">
          <p className="font-body text-body-md text-light-text-muted">
            No matching transactions found.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-light-border">
          {filtered.map((tx) => {
            const isIncome = tx.type === "income";
            const isTransfer = tx.type === "transfer";
            return (
              <div key={tx.id} className="py-md flex items-center justify-between gap-md">
                <div className="min-w-0">
                  <p className="font-body text-body-lg text-light-text truncate">
                    {tx.description}
                  </p>
                  <p className="font-label text-label-sm text-light-text-muted">
                    {tx.category} · {isTransfer ? "Transfer (not counted as spending) · " : ""}{formatDateLabel(tx.date)}
                  </p>
                </div>
                <div className="flex items-center gap-md shrink-0">
                  <span
                    className={`font-mono text-mono-md tabular-nums ${
                      isIncome ? "text-success" : isTransfer ? "text-light-primary" : "text-light-text"
                    }`}
                  >
                    {isIncome ? "+" : isTransfer ? "⇄ " : "-"}
                    {formatINR(tx.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEdit(tx)}
                    className="p-xs rounded-sm text-light-text-muted hover:text-light-primary hover:bg-light-surface-2"
                    aria-label={`Edit ${tx.description}`}
                  >
                    <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                      edit
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(tx.id)}
                    className="p-xs rounded-sm text-light-text-muted hover:text-danger hover:bg-light-surface-2"
                    aria-label={`Delete ${tx.description}`}
                  >
                    <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
