import React, { useState } from "react";
import { BILL_FREQUENCIES, getBillStatus } from "../../services/finance/billsService";
import {
  TRANSACTION_CATEGORIES,
  formatDateLabel,
  formatINR,
  getTodayISO,
} from "../../services/finance/financeConstants";

export default function BillsSection({ bills, onAdd, onUpdate, onDelete }) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Utilities");
  const [dueDate, setDueDate] = useState(getTodayISO);
  const [frequency, setFrequency] = useState("monthly");
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const num = Number(amount);
    if (!name.trim() || !Number.isFinite(num) || num <= 0 || !dueDate) {
      setError("Please enter a valid bill name, positive amount, and due date.");
      return;
    }

    if (editingId) {
      onUpdate(editingId, { name: name.trim(), amount: num, category, dueDate, frequency });
      setEditingId(null);
    } else {
      onAdd({ name: name.trim(), amount: num, category, dueDate, frequency, paid: false });
    }
    setName("");
    setAmount("");
  };

  const handleEdit = (bill) => {
    setEditingId(bill.id);
    setName(bill.name);
    setAmount(String(bill.amount));
    setCategory(bill.category);
    setDueDate(bill.dueDate);
    setFrequency(bill.frequency);
  };

  return (
    <div className="flex flex-col gap-2xl">
      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <h2 className="font-headline text-headline-md text-light-text">
          {editingId ? "Edit bill or subscription" : "Add bill or subscription"}
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-md items-end">
          <div className="flex flex-col gap-xs lg:col-span-2">
            <label className="font-label text-label-sm text-light-text">Bill name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Airtel Fiber"
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Amount (₹)</label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="999"
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-mono text-mono-md"
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            >
              {TRANSACTION_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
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
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-text">Frequency</label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="rounded-sm border border-light-border bg-light-surface px-md py-sm font-body text-body-md"
            >
              {BILL_FREQUENCIES.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-6 flex items-center justify-between gap-md">
            {error ? <p className="font-label text-label-sm text-danger">{error}</p> : <span />}
            <div className="flex gap-sm">
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setName("");
                    setAmount("");
                  }}
                  className="min-h-5xl px-lg py-sm rounded-sm border border-light-border font-label text-label-md"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="min-h-5xl px-xl py-sm rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
              >
                {editingId ? "Save bill" : "Add bill"}
              </button>
            </div>
          </div>
        </form>
      </section>

      <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-lg shadow-sm">
        <h2 className="font-headline text-headline-md text-light-text">Bills &amp; Subscriptions</h2>
        {bills.length === 0 ? (
          <p className="font-body text-body-md text-light-text-muted">No bills or subscriptions added yet.</p>
        ) : (
          <div className="divide-y divide-light-border">
            {bills.map((bill) => {
              const status = getBillStatus(bill);
              const badgeClass =
                status === "paid"
                  ? "bg-light-surface-2 text-success"
                  : status === "overdue"
                  ? "bg-light-surface-2 text-danger"
                  : "bg-light-primary-soft text-light-on-primary-soft";
              return (
                <div key={bill.id} className="py-md flex flex-wrap items-center justify-between gap-md">
                  <div>
                    <div className="flex items-center gap-sm">
                      <p className="font-body text-body-lg text-light-text">{bill.name}</p>
                      <span className={`px-sm py-xs rounded-full font-label text-label-sm capitalize ${badgeClass}`}>
                        {status}
                      </span>
                    </div>
                    <p className="font-label text-label-sm text-light-text-muted">
                      {bill.category} · {bill.frequency} · Due {formatDateLabel(bill.dueDate)}
                      {bill.lastPaidDate ? ` · Last paid ${formatDateLabel(bill.lastPaidDate)}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-md">
                    <span className="font-mono text-mono-md text-light-text tabular-nums">
                      {formatINR(bill.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdate(bill.id, { paid: !bill.paid })}
                      className="px-md py-xs rounded-sm border border-light-border font-label text-label-sm hover:bg-light-surface-2"
                    >
                      {bill.paid
                        ? "Mark unpaid"
                        : bill.frequency === "one-time"
                        ? "Mark paid"
                        : "Pay & schedule next"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(bill)}
                      className="p-xs rounded-sm text-light-text-muted hover:text-light-primary"
                      aria-label={`Edit ${bill.name}`}
                    >
                      <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(bill.id)}
                      className="p-xs rounded-sm text-light-text-muted hover:text-danger"
                      aria-label={`Delete ${bill.name}`}
                    >
                      <span className="material-symbols-outlined text-headline-sm" aria-hidden="true">delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
