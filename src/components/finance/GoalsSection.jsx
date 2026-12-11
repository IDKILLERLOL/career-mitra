import React, { useState } from "react";
import { computeGoalMetrics } from "../../services/finance/goalsService";
import { formatDateLabel, formatINR } from "../../services/finance/financeConstants";

export default function GoalsSection({ goals, monthlySavingsPace, onAdd, onUpdate, onDelete }) {
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("");
  const [targetDate, setTargetDate] = useState("2027-06-30");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const target = Number(targetAmount);
    const current = Number(currentAmount || 0);
    if (!name.trim() || !Number.isFinite(target) || target <= 0 || !targetDate) {
      setError("Enter a valid goal name, positive target amount, and target date.");
      return;
    }
    onAdd({ name: name.trim(), targetAmount: target, currentAmount: Math.max(0, current), targetDate });
    setName("");
    setTargetAmount("");
    setCurrentAmount("");
  };

  return (
    <div className="flex flex-col gap-2xl">
      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <h2 className="font-headline text-headline-md text-light-text">Create Savings Goal</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-md items-end">
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Goal name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Emergency Fund" className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md" />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Target (₹)</label>
            <input type="number" min="1" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="150000" className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-mono text-mono-md" />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Saved so far (₹)</label>
            <input type="number" min="0" value={currentAmount} onChange={(e) => setCurrentAmount(e.target.value)} placeholder="25000" className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-mono text-mono-md" />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Target date</label>
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md" />
          </div>
          <button type="submit" className="min-h-5xl px-xl py-sm rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md">
            Add goal
          </button>
        </form>
        {error && <p className="font-label text-label-sm text-danger">{error}</p>}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
        {goals.map((goal) => {
          const metrics = computeGoalMetrics(goal, monthlySavingsPace);
          const statusColor =
            metrics.status === "ahead"
              ? "text-success"
              : metrics.status === "behind"
              ? "text-danger"
              : "text-light-primary";

          return (
            <article key={goal.id} className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-md shadow-sm">
              <div className="flex items-start justify-between gap-md">
                <div>
                  <h3 className="font-headline text-headline-md text-light-text">{goal.name}</h3>
                  <p className="font-label text-label-sm text-light-text-muted">
                    Target {formatINR(goal.targetAmount)} by {formatDateLabel(goal.targetDate)}
                  </p>
                </div>
                <button type="button" onClick={() => onDelete(goal.id)} className="p-xs text-light-text-muted hover:text-danger" aria-label={`Delete ${goal.name}`}>
                  <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">delete</span>
                </button>
              </div>

              <div className="w-full h-sm rounded-full bg-light-surface-2 overflow-hidden">
                <div className="h-full rounded-full bg-light-primary" style={{ width: `${metrics.progressPct}%` }} />
              </div>

              <div className="grid grid-cols-2 gap-sm text-body-md">
                <div>
                  <span className="font-label text-label-sm text-light-text-muted">Saved</span>
                  <p className="font-mono text-mono-md text-light-text">{formatINR(goal.currentAmount)} ({metrics.progressPct}%)</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-text-muted">Remaining</span>
                  <p className="font-mono text-mono-md text-light-text">{formatINR(metrics.remaining)}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-text-muted">Required / month</span>
                  <p className="font-mono text-mono-md text-light-text">{formatINR(metrics.requiredMonthly)}</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-text-muted">Pace · Est. completion</span>
                  <p className={`font-label text-label-md capitalize ${statusColor}`}>
                    {metrics.status} · {metrics.estimatedCompletion}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-sm pt-xs">
                <button
                  type="button"
                  onClick={() => onUpdate(goal.id, { currentAmount: (Number(goal.currentAmount) || 0) + 5000 })}
                  className="px-md py-xs rounded-sm border border-light-border font-label text-label-sm hover:bg-light-surface-2"
                >
                  + ₹5,000 saved
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
