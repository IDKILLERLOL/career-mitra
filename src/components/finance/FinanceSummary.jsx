import React from "react";
import { formatINR } from "../../services/finance/financeConstants";

export default function FinanceSummary({
  income,
  expense,
  savings,
  savingsRate,
  budgetUtilizationPct,
  totalBudgetLimit,
  netWorth,
  goalProgressPct,
  goalCount,
  periodLabel = "this month",
}) {
  return (
    <section aria-label="Key financial numbers" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
      <article className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-xs shadow-sm">
        <span className="font-label text-label-md text-light-text-muted">Spent ({periodLabel})</span>
        <p className="font-display text-display-lg text-light-text tabular-nums">{formatINR(expense)}</p>
        <span className="font-label text-label-sm text-light-text-muted">
          Income: {formatINR(income)} · {budgetUtilizationPct}% of {formatINR(totalBudgetLimit)} budget
        </span>
      </article>

      <article className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-xs shadow-sm">
        <span className="font-label text-label-md text-light-text-muted">Net savings ({periodLabel})</span>
        <p className="font-display text-display-lg text-light-primary tabular-nums">{savingsRate}%</p>
        <span className="font-label text-label-sm text-light-text-muted">
          {savings >= 0 ? `${formatINR(savings)} saved` : `${formatINR(Math.abs(savings))} deficit`}
        </span>
      </article>

      <article className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-xs shadow-sm">
        <span className="font-label text-label-md text-light-text-muted">Net worth</span>
        <p className="font-display text-display-lg text-light-text tabular-nums">{formatINR(netWorth)}</p>
        <span className="font-label text-label-sm text-light-text-muted">Assets minus liabilities</span>
      </article>

      <article className="bg-light-surface border border-light-border rounded-md p-xl flex flex-col gap-xs shadow-sm">
        <span className="font-label text-label-md text-light-text-muted">Savings goals</span>
        <p className="font-display text-display-lg text-light-text tabular-nums">{goalProgressPct}%</p>
        <span className="font-label text-label-sm text-light-text-muted">
          Across {goalCount} active {goalCount === 1 ? "goal" : "goals"}
        </span>
      </article>
    </section>
  );
}
