import React from "react";
import { formatINR } from "../../services/finance/financeConstants";

export default function SpendingCharts({ spendingByCategory, income, expense, periodLabel = "this period" }) {
  const entries = Object.entries(spendingByCategory).sort((a, b) => b[1] - a[1]);
  const maxVal = entries.length > 0 ? entries[0][1] : 1;
  const totalCashflow = income + expense;
  const hasCashflow = totalCashflow > 0;
  const incomePct = hasCashflow ? Math.round((income / totalCashflow) * 100) : 0;
  const expensePct = hasCashflow ? 100 - incomePct : 0;
  const netSavings = income - expense;
  const savingsRate = income > 0 ? Math.round((netSavings / income) * 100) : 0;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-2xl">
      <div className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <h2 className="font-headline text-headline-md text-light-text">
          Spending by category ({periodLabel})
        </h2>
        {entries.length === 0 ? (
          <p className="font-body text-body-md text-light-text-muted">
            No expenses recorded for {periodLabel} yet.
          </p>
        ) : (
          <div className="flex flex-col gap-md">
            {entries.map(([category, amount]) => {
              const widthPct = Math.max(4, Math.round((amount / maxVal) * 100));
              return (
                <div key={category} className="flex flex-col gap-xs">
                  <div className="flex justify-between text-body-md">
                    <span className="font-label text-label-md text-light-text">{category}</span>
                    <span className="font-mono text-mono-md text-light-text tabular-nums">
                      {formatINR(amount)}
                    </span>
                  </div>
                  <div className="w-full h-sm rounded-full bg-light-surface-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-light-primary"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <h2 className="font-headline text-headline-md text-light-text">
          Income vs Expenses
        </h2>
        <div className="flex flex-col gap-md">
          <div className="w-full h-lg rounded-full bg-light-surface-2 overflow-hidden flex">
            <div
              className={`h-full ${hasCashflow ? "bg-success" : "bg-light-border"}`}
              style={{ width: `${incomePct}%` }}
              title={`Income: ${formatINR(income)}`}
            />
            <div
              className="h-full bg-danger"
              style={{ width: `${expensePct}%` }}
              title={`Expenses: ${formatINR(expense)}`}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-md pt-sm">
            <div className="p-md rounded-sm bg-light-surface-2">
              <p className="font-label text-label-sm text-light-text-muted">Total Income</p>
              <p className="font-mono text-headline-sm text-success tabular-nums">
                {formatINR(income)}
              </p>
            </div>
            <div className="p-md rounded-sm bg-light-surface-2">
              <p className="font-label text-label-sm text-light-text-muted">Total Expenses</p>
              <p className="font-mono text-headline-sm text-danger tabular-nums">
                {formatINR(expense)}
              </p>
            </div>
            <div className="p-md rounded-sm bg-light-surface-2">
              <p className="font-label text-label-sm text-light-text-muted">
                Net Savings ({savingsRate}%)
              </p>
              <p className={`font-mono text-headline-sm tabular-nums ${netSavings >= 0 ? "text-light-primary" : "text-danger"}`}>
                {formatINR(netSavings)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
