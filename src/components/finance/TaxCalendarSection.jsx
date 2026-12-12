import React, { useState } from "react";
import { formatDateLabel } from "../../services/finance/financeConstants";

export default function TaxCalendarSection({
  fyStartYear,
  onChangeFy,
  reminders,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
}) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(`${fyStartYear}-07-31`);
  const [category, setCategory] = useState("ITR Filing");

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
          <strong>Informational reminders only:</strong> Dates below are configurable by financial
          year for general awareness and do not constitute personalised tax advice.
        </p>
      </div>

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
