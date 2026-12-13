import React, { useState } from "react";
import { formatDateLabel, formatINR, getTodayISO } from "../../services/finance/financeConstants";
import { computeGoalMetrics } from "../../services/finance/goalsService";

export default function SalarySavingsSection({
  salaries,
  onAddSalary,
  onDeleteSalary,
  monthlyIncome,
  monthlyExpense,
  monthlySavings,
  savingsRate,
  goals = [],
  onUpdateGoal,
  onGoToGoals,
  periodLabel = "selected period",
}) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getTodayISO);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const totalRequiredMonthly = goals.reduce((sum, g) => {
    const m = computeGoalMetrics(g, Math.max(0, monthlySavings));
    return sum + m.requiredMonthly;
  }, 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0 || !date || !description.trim()) {
      setError("Enter a valid salary amount, date, and description.");
      return;
    }
    onAddSalary({ amount: num, date, description: description.trim() });
    setAmount("");
    setDescription("");
  };

  return (
    <div className="flex flex-col gap-2xl">
      <section className="grid grid-cols-1 md:grid-cols-3 gap-lg">
        <article className="bg-light-surface border border-light-border rounded-md p-xl shadow-sm">
          <p className="font-label text-label-md text-light-text-muted">Income ({periodLabel})</p>
          <p className="font-display text-display-lg text-success tabular-nums">{formatINR(monthlyIncome)}</p>
        </article>
        <article className="bg-light-surface border border-light-border rounded-md p-xl shadow-sm">
          <p className="font-label text-label-md text-light-text-muted">Net Savings ({periodLabel})</p>
          <p className={`font-display text-display-lg tabular-nums ${monthlySavings >= 0 ? "text-light-text" : "text-danger"}`}>
            {formatINR(monthlySavings)}
          </p>
        </article>
        <article className="bg-light-surface border border-light-border rounded-md p-xl shadow-sm">
          <p className="font-label text-label-md text-light-text-muted">Savings Rate</p>
          <p className="font-display text-display-lg text-light-primary tabular-nums">{savingsRate}%</p>
          <p className="font-label text-label-sm text-light-text-muted">
            Expenses: {formatINR(monthlyExpense)}
          </p>
        </article>
      </section>

      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div>
            <h2 className="font-headline text-headline-md text-light-text">Savings Goals Pace</h2>
            <p className="font-label text-label-sm text-light-text-muted">
              {goals.length === 0
                ? "Create savings goals to map your net savings toward targets."
                : `Required across ${goals.length} ${goals.length === 1 ? "goal" : "goals"}: ${formatINR(totalRequiredMonthly)}/mo · Current net savings: ${formatINR(Math.max(0, monthlySavings))}`}
            </p>
          </div>
          {onGoToGoals && (
            <button
              type="button"
              onClick={onGoToGoals}
              className="font-label text-label-md text-light-primary hover:underline"
            >
              Manage goals
            </button>
          )}
        </div>
        {goals.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            {goals.map((goal) => {
              const metrics = computeGoalMetrics(goal, Math.max(0, monthlySavings));
              return (
                <article key={goal.id} className="border border-light-border rounded-sm p-lg flex flex-col gap-sm">
                  <div className="flex items-center justify-between gap-sm">
                    <span className="font-label text-label-md text-light-text font-semibold">{goal.name}</span>
                    <span className="font-mono text-label-sm text-light-text-muted">
                      {metrics.progressPct}% · {metrics.status}
                    </span>
                  </div>
                  <div className="w-full h-sm rounded-full bg-light-surface-2 overflow-hidden">
                    <div className="h-full rounded-full bg-light-primary" style={{ width: `${metrics.progressPct}%` }} />
                  </div>
                  <div className="flex items-center justify-between gap-sm text-label-sm text-light-text-muted">
                    <span>
                      {formatINR(goal.currentAmount)} / {formatINR(goal.targetAmount)}
                    </span>
                    {onUpdateGoal && metrics.remaining > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateGoal(goal.id, {
                            currentAmount: (Number(goal.currentAmount) || 0) + 5000,
                          })
                        }
                        className="px-sm py-xs rounded-sm border border-light-border text-light-text hover:bg-light-surface-2"
                      >
                        + ₹5,000
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <h2 className="font-headline text-headline-md text-light-text">Log Salary</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-md items-end">
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Amount (₹)</label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="65000"
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-mono text-mono-md"
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="December Salary"
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            />
          </div>
          <button
            type="submit"
            className="min-h-5xl px-xl py-sm rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
          >
            Add salary
          </button>
        </form>
        {error && <p className="font-label text-label-sm text-danger">{error}</p>}

        <div className="divide-y divide-light-border pt-md">
          {salaries.length === 0 ? (
            <p className="font-body text-body-md text-light-text-muted">No salary entries yet.</p>
          ) : (
            salaries.map((s) => (
              <div key={s.id} className="py-md flex items-center justify-between gap-md">
                <div>
                  <p className="font-body text-body-lg text-light-text">{s.description}</p>
                  <p className="font-label text-label-sm text-light-text-muted">{formatDateLabel(s.date)}</p>
                </div>
                <div className="flex items-center gap-md">
                  <span className="font-mono text-mono-md text-success tabular-nums">
                    +{formatINR(s.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteSalary(s.id)}
                    className="p-xs rounded-sm text-light-text-muted hover:text-danger"
                    aria-label={`Delete ${s.description}`}
                  >
                    <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
