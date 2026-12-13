import React, { useEffect, useState } from "react";
import {
  TRANSACTION_CATEGORIES,
  autoCategorize,
  getTodayISO,
} from "../../services/finance/financeConstants";

export default function TransactionModal({ isOpen, initialTransaction, onClose, onSave }) {
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Food");
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [date, setDate] = useState(getTodayISO);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (initialTransaction) {
      setType(initialTransaction.type || "expense");
      setAmount(String(initialTransaction.amount ?? ""));
      setDescription(initialTransaction.description || "");
      setCategory(initialTransaction.category || "Other");
      setCategoryTouched(true);
      setDate(initialTransaction.date || getTodayISO());
    } else {
      setType("expense");
      setAmount("");
      setDescription("");
      setCategory("Food");
      setCategoryTouched(false);
      setDate(getTodayISO());
    }
  }, [isOpen, initialTransaction]);

  if (!isOpen) return null;

  const handleDescriptionChange = (val) => {
    setDescription(val);
    if (!categoryTouched) {
      setCategory(type === "transfer" ? "Investments" : autoCategorize(val, type));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Amount must be a positive number.");
      return;
    }
    if (!description.trim()) {
      setError("Description is required.");
      return;
    }
    if (!date) {
      setError("Date is required.");
      return;
    }

    onSave({
      id: initialTransaction?.id || null,
      type,
      amount: numericAmount,
      description: description.trim(),
      category,
      date,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transaction-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-light-surface border border-light-border rounded-md shadow-lg w-full max-w-md p-2xl flex flex-col gap-lg">
        <div className="flex items-center justify-between">
          <h2 id="transaction-modal-title" className="font-headline text-headline-md text-light-text">
            {initialTransaction ? "Edit transaction" : "Add transaction"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-xs rounded-sm text-light-text-muted hover:text-light-text"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-md">
          <div className="flex flex-col gap-xs">
            <label htmlFor="tx-type" className="font-label text-label-md text-light-text">
              Type
            </label>
            <select
              id="tx-type"
              value={type}
              onChange={(e) => {
                const nextType = e.target.value;
                setType(nextType);
                if (!categoryTouched) {
                  setCategory(nextType === "transfer" ? "Investments" : autoCategorize(description, nextType));
                }
              }}
              className="rounded-sm border border-light-border bg-light-surface text-light-text px-md py-sm font-body text-body-md"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
              <option value="transfer">Transfer / Savings / Investment</option>
            </select>
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="tx-amount" className="font-label text-label-md text-light-text">
              Amount (₹)
            </label>
            <input
              id="tx-amount"
              type="number"
              min="1"
              step="0.01"
              required
              placeholder="e.g. 500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rounded-sm border border-light-border bg-light-surface text-light-text px-md py-sm font-mono text-mono-md"
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="tx-description" className="font-label text-label-md text-light-text">
              Description
            </label>
            <input
              id="tx-description"
              type="text"
              maxLength={120}
              required
              placeholder="e.g. Swiggy order or Metro recharge"
              value={description}
              onChange={(e) => handleDescriptionChange(e.target.value)}
              className="rounded-sm border border-light-border bg-light-surface text-light-text px-md py-sm font-body text-body-md"
            />
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="tx-category" className="font-label text-label-md text-light-text">
              Category
            </label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setCategoryTouched(true);
              }}
              className="rounded-sm border border-light-border bg-light-surface text-light-text px-md py-sm font-body text-body-md"
            >
              {TRANSACTION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-xs">
            <label htmlFor="tx-date" className="font-label text-label-md text-light-text">
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-sm border border-light-border bg-light-surface text-light-text px-md py-sm font-body text-body-md"
            />
          </div>

          {error && <p className="font-label text-label-sm text-danger">{error}</p>}

          <div className="flex items-center justify-end gap-sm pt-sm">
            <button
              type="button"
              onClick={onClose}
              className="min-h-5xl px-lg py-sm rounded-sm border border-light-border text-light-text hover:bg-light-surface-2 font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-5xl px-xl py-sm rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-hover font-label text-label-md"
            >
              {initialTransaction ? "Save changes" : "Add transaction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
