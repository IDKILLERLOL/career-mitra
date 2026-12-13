import React from "react";
import { formatINR } from "../../services/finance/financeConstants";

export default function BudgetOverview({ budgets, spendingByCategory }) {
  return (
    <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
      <h2 className="font-headline text-headline-md text-light-text" data-design-text-token="headline-md">
        Category budgets
      </h2>
      {budgets.length === 0 ? (
        <p className="font-body text-body-md text-light-text-muted">
          No category budgets set yet. Create one in the Budgets &amp; Goals tab.
        </p>
      ) : (
        <div className="flex flex-col gap-lg">
          {budgets.map((item) => {
            const spent = spendingByCategory[item.category] || 0;
            const limit = Number(item.limit) || 0;
            const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            const barWidth = Math.min(100, pct);
            const isOver = pct > 100;
            const isWarn = !isOver && pct >= 80;
            const barColor = isOver ? "bg-danger" : isWarn ? "bg-warning" : "bg-light-primary";

            return (
              <div key={item.id} className="flex flex-col gap-xs">
                <div className="flex justify-between items-center gap-sm">
                  <span className="font-body text-body-lg text-light-text">{item.category}</span>
                  <span className="font-mono text-mono-md text-light-text tabular-nums">
                    {formatINR(spent)} / {formatINR(limit)}
                  </span>
                </div>
                <div className="w-full h-sm rounded-full bg-light-surface-2 overflow-hidden">
                  <div className={`h-full rounded-full ${barColor}`} style={{ width: `${barWidth}%` }} />
                </div>
                {isOver ? (
                  <span className="font-label text-label-sm text-danger">
                    Overspent by {formatINR(spent - limit)}
                  </span>
                ) : isWarn ? (
                  <span className="font-label text-label-sm text-warning">
                    Warning: {pct}% used · {formatINR(limit - spent)} remaining
                  </span>
                ) : (
                  <span className="font-label text-label-sm text-light-text-muted">
                    {formatINR(limit - spent)} remaining
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
