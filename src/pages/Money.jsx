import React from "react";
import { useApp } from "../context/AppContext";

export default function Money() {
  const { state } = useApp();

  const totalSpent = state.transactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const totalLimit = state.budgets.reduce((sum, b) => sum + (Number(b.limit) || 0), 0);

  return (
    <>
      <header className="bg-light-surface border-b border-light-border px-3xl py-lg flex items-center justify-between gap-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-text">Money</h1>
          <p className="font-body text-body-md text-light-text-muted">
            {state.lifeStage} finance tracker · clear numbers, no guesswork
          </p>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3xl py-2xl flex flex-col gap-2xl">
        <section aria-label="Key financial numbers" className="grid grid-cols-1 md:grid-cols-4 gap-lg">
          <article className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-xs shadow-sm">
            <span className="font-label text-label-md text-light-text-muted">Spent this month</span>
            <p className="font-display text-display-lg text-light-text tabular-nums">
              ₹{totalSpent.toLocaleString("en-IN")}
            </p>
            <span className="font-label text-label-sm text-light-text-muted">
              of ₹{totalLimit.toLocaleString("en-IN")} budget
            </span>
          </article>
          <article className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-xs shadow-sm">
            <span className="font-label text-label-md text-light-text-muted">Savings rate</span>
            <p className="font-display text-display-lg text-light-primary tabular-nums">0%</p>
            <span className="font-label text-label-sm text-light-text-muted">₹0 saved</span>
          </article>
          <article className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-xs shadow-sm">
            <span className="font-label text-label-md text-light-text-muted">Net worth</span>
            <p className="font-display text-display-lg text-light-text tabular-nums">₹0</p>
            <span className="font-label text-label-sm text-light-text-muted">No assets logged</span>
          </article>
          <article className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-xs shadow-sm">
            <span className="font-label text-label-md text-light-text-muted">Emergency fund</span>
            <p className="font-display text-display-lg text-light-text tabular-nums">₹0</p>
            <span className="font-label text-label-sm text-light-text-muted">No target set</span>
          </article>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2xl">
          <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
            <h2 className="font-headline text-headline-md text-light-text">Category budgets</h2>
            {state.budgets.length > 0 ? (
              <div className="flex flex-col gap-lg">
                {state.budgets.map((b) => (
                  <div key={b.id} className="flex justify-between">
                    <span className="font-body text-body-lg text-light-text">{b.category}</span>
                    <span className="font-mono text-mono-md text-light-text tabular-nums">
                      ₹{b.spent.toLocaleString("en-IN")} / ₹{b.limit.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-md text-light-text-muted">No budgets configured yet.</p>
            )}
          </section>

          <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
            <h2 className="font-headline text-headline-md text-light-text">Recent transactions</h2>
            {state.transactions.length > 0 ? (
              <div className="divide-y divide-light-border">
                {state.transactions.map((t) => (
                  <div key={t.id} className="py-md flex items-center justify-between gap-md">
                    <div>
                      <p className="font-body text-body-lg text-light-text">{t.title}</p>
                      <p className="font-label text-label-sm text-light-text-muted">
                        {t.category} · {t.date}
                      </p>
                    </div>
                    <span className="font-mono text-mono-md text-light-text tabular-nums">
                      ₹{Number(t.amount).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-md text-light-text-muted">
                No transactions imported or added yet.
              </p>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
