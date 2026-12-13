import React, { useMemo, useState } from "react";
import { formatDateLabel, formatINR } from "../../services/finance/financeConstants";
import { estimateIndianTax } from "../../services/finance/taxService";

export default function TaxCalendarSection({
  fyStartYear,
  onChangeFy,
  reminders,
  annualIncome = 0,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
}) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(`${fyStartYear}-07-31`);
  const [category] = useState("ITR Filing");
  const [regime, setRegime] = useState("new");
  const [deductions80C, setDeductions80C] = useState("0");
  const [otherDeductions, setOtherDeductions] = useState("0");

  const taxEstimate = useMemo(
    () =>
      estimateIndianTax({
        annualIncome,
        regime,
        deductions80C: Number(deductions80C) || 0,
        otherDeductions: Number(otherDeductions) || 0,
      }),
    [annualIncome, regime, deductions80C, otherDeductions]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return;
    onAddReminder({ title: title.trim(), dueDate, category });
    setTitle("");
  };

  return (
    <div className="flex flex-col gap-2xl">
      <div className="p-lg rounded-md border border-warning bg-light-surface-2">
        <p className="font-body text-body-md text-light-text">
          <strong>Informational reminders only:</strong> Dates and tax estimates below are based on
          your logged FY {fyStartYear}-{String(fyStartYear + 1).slice(-2)} income for general awareness
          and do not constitute personalised tax advice.
        </p>
      </div>

      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div>
            <h2 className="font-headline text-headline-md text-light-text">
              FY {fyStartYear}-{String(fyStartYear + 1).slice(-2)} Income Tax Estimate
            </h2>
            <p className="font-label text-label-sm text-light-text-muted">
              Calculated automatically from your logged salaries and income transactions
            </p>
          </div>
          <select
            value={regime}
            onChange={(e) => setRegime(e.target.value)}
            aria-label="Select Tax Regime"
            className="rounded-sm border border-light-border bg-light-surface px-md py-xs font-label text-label-md"
          >
            <option value="new">New Regime (Std. ₹75,000)</option>
            <option value="old">Old Regime (Std. ₹50,000 + 80C/Other)</option>
          </select>
        </div>

        {regime === "old" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <div className="flex flex-col gap-xs">
              <label className="font-label text-label-sm text-light-text">80C Deductions (max ₹1,50,000)</label>
              <input
                type="number"
                min="0"
                max="150000"
                value={deductions80C}
                onChange={(e) => setDeductions80C(e.target.value)}
                className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-mono text-mono-md"
              />
            </div>
            <div className="flex flex-col gap-xs">
              <label className="font-label text-label-sm text-light-text">Other Eligible Deductions (₹)</label>
              <input
                type="number"
                min="0"
                value={otherDeductions}
                onChange={(e) => setOtherDeductions(e.target.value)}
                className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-mono text-mono-md"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
          <div className="p-md rounded-sm bg-light-surface-2">
            <p className="font-label text-label-sm text-light-text-muted">FY Gross Income</p>
            <p className="font-mono text-headline-sm text-light-text tabular-nums">{formatINR(taxEstimate.gross)}</p>
          </div>
          <div className="p-md rounded-sm bg-light-surface-2">
            <p className="font-label text-label-sm text-light-text-muted">Total Deductions</p>
            <p className="font-mono text-headline-sm text-success tabular-nums">{formatINR(taxEstimate.totalDeductions)}</p>
          </div>
          <div className="p-md rounded-sm bg-light-surface-2">
            <p className="font-label text-label-sm text-light-text-muted">Taxable Income</p>
            <p className="font-mono text-headline-sm text-light-text tabular-nums">{formatINR(taxEstimate.taxableIncome)}</p>
          </div>
          <div className="p-md rounded-sm bg-light-surface-2">
            <p className="font-label text-label-sm text-light-text-muted">Est. Tax + 4% Cess</p>
            <p className="font-mono text-headline-sm text-light-primary tabular-nums">{formatINR(taxEstimate.totalTax)}</p>
          </div>
        </div>
      </section>

      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <h2 className="font-headline text-headline-md text-light-text">
            Indian Tax Reminder Calendar
          </h2>
          <select
            value={fyStartYear}
            onChange={(e) => onChangeFy(Number(e.target.value))}
            aria-label="Select Financial Year"
            className="rounded-sm border border-light-border bg-light-surface px-md py-xs font-label text-label-md"
          >
            <option value={2025}>FY 2025-26</option>
            <option value={2026}>FY 2026-27</option>
            <option value={2027}>FY 2027-28</option>
          </select>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-md items-end">
          <div className="flex flex-col gap-xs sm:col-span-2">
            <label className="font-label text-label-sm text-light-text">Reminder title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Download Form 26AS & AIS"
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Due date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            />
          </div>
          <button
            type="submit"
            className="min-h-5xl px-xl py-sm rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
          >
            Add reminder
          </button>
        </form>

        <div className="divide-y divide-light-border">
          {reminders.map((r) => (
            <div key={r.id} className="py-md flex items-center justify-between gap-md">
              <label className="flex items-center gap-md cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(r.completed)}
                  onChange={() => onToggleReminder(r.id)}
                  className="rounded border-light-border text-light-primary"
                />
                <div>
                  <p
                    data-completed={r.completed ? "true" : "false"}
                    className={`cm-strike font-body text-body-md ${r.completed ? "text-light-text-muted" : "text-light-text"}`}
                  >
                    {r.title}
                  </p>
                  <p className="font-label text-label-sm text-light-text-muted">
                    {r.category} · {formatDateLabel(r.dueDate)}
                  </p>
                </div>
              </label>
              <button
                type="button"
                onClick={() => onDeleteReminder(r.id)}
                className="p-xs text-light-text-muted hover:text-danger"
                aria-label={`Delete ${r.title}`}
              >
                <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">delete</span>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
