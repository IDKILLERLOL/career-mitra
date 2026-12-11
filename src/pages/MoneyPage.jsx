import { useEffect, useState } from "react";
import { collection, addDoc, getDocs, deleteDoc, doc, query, orderBy } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../context/AuthContext";
import { formatINR } from "../lib/stages";
import AppShell from "../components/AppShell";

const EXPENSE_CATEGORIES = ["Food", "Rent", "Subscriptions", "EMI", "Transport", "Other"];

const TAX_CALENDAR = [
  { date: "15 Jun", label: "Advance Tax — Q1 (15%)" },
  { date: "31 Jul", label: "ITR Filing Deadline (Non-audit)" },
  { date: "15 Sep", label: "Advance Tax — Q2 (45%)" },
  { date: "15 Dec", label: "Advance Tax — Q3 (75%)" },
  { date: "15 Mar", label: "Advance Tax — Q4 (100%)" },
];

export default function MoneyPage() {
  const { user, showToast } = useAuth();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  const [kind, setKind] = useState("expense"); // "expense" | "income" | "bill"
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const q = query(collection(db, "users", user.uid, "finance"), orderBy("createdAt", "desc"));
        const snap = await getDocs(q);
        if (!active) return;
        setEntries(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!user) return;
    const amt = Number(amount);
    if (!title.trim() || !amt || amt <= 0) {
      showToast("Enter a valid description and positive ₹ amount.", "error");
      return;
    }
    setSaving(true);
    try {
      const item = {
        kind,
        title: title.trim(),
        amount: Math.round(amt),
        category: kind === "income" ? "Salary / Income" : category,
        dueDate: dueDate || "",
        createdAt: new Date().toISOString(),
      };
      const ref = await addDoc(collection(db, "users", user.uid, "finance"), item);
      setEntries((prev) => [{ id: ref.id, ...item }, ...prev]);
      setTitle("");
      setAmount("");
      setDueDate("");
      showToast("Entry saved to Firestore.");
    } catch {
      showToast("Could not save entry.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).slice(1).filter(Boolean).slice(0, 20);
    let imported = 0;
    for (const line of lines) {
      const [desc, rawAmt, cat] = line.split(",").map((s) => s?.trim());
      const amt = Math.abs(Number(rawAmt));
      if (desc && amt > 0) {
        const item = {
          kind: Number(rawAmt) < 0 ? "expense" : "expense",
          title: desc,
          amount: Math.round(amt),
          category: cat || "Other",
          dueDate: "",
          createdAt: new Date().toISOString(),
        };
        const ref = await addDoc(collection(db, "users", user.uid, "finance"), item);
        setEntries((prev) => [{ id: ref.id, ...item }, ...prev]);
        imported++;
      }
    }
    showToast(`Imported ${imported} CSV rows.`);
    e.target.value = "";
  };

  const handleDelete = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "users", user.uid, "finance", id));
      setEntries((prev) => prev.filter((x) => x.id !== id));
    } catch {
      showToast("Could not delete entry.", "error");
    }
  };

  const totalIncome = entries
    .filter((e) => e.kind === "income")
    .reduce((acc, e) => acc + (e.amount || 0), 0);
  const totalSpend = entries
    .filter((e) => e.kind !== "income")
    .reduce((acc, e) => acc + (e.amount || 0), 0);
  const netSaved = totalIncome - totalSpend;
  const savingsRate = totalIncome > 0 ? Math.round((netSaved / totalIncome) * 100) : 0;

  return (
    <AppShell
      active="money"
      headerTitle="Money"
      headerSubtitle="Expenses, bills, savings rate, and tax reminders in ₹"
    >
      {/* Four Big Numbers */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-md">
        <div className="cm-card p-lg">
          <p className="font-label text-label-sm cm-muted">Income logged</p>
          <p className="font-mono text-headline-md font-bold cm-text cm-num mt-xs">
            {formatINR(totalIncome)}
          </p>
        </div>
        <div className="cm-card p-lg">
          <p className="font-label text-label-sm cm-muted">Total spend</p>
          <p className="font-mono text-headline-md font-bold cm-text cm-num mt-xs">
            {formatINR(totalSpend)}
          </p>
        </div>
        <div className="cm-card p-lg">
          <p className="font-label text-label-sm cm-muted">Net balance</p>
          <p className="font-mono text-headline-md font-bold cm-ink cm-num mt-xs">
            {formatINR(netSaved)}
          </p>
        </div>
        <div className="cm-card p-lg">
          <p className="font-label text-label-sm cm-muted">Savings rate</p>
          <p className="font-mono text-headline-md font-bold cm-success-ink cm-num mt-xs">
            {savingsRate}%
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2xl items-start">
        <div className="lg:col-span-2 flex flex-col gap-2xl">
          {/* Quick Add Entry */}
          <section className="cm-card cm-shadow-1 p-2xl flex flex-col gap-lg">
            <div className="flex flex-wrap items-center justify-between gap-md">
              <h2 className="font-headline text-headline-md font-bold cm-text">
                Add expense, bill, or salary
              </h2>
              <label className="cm-btn cm-btn-secondary !min-h-[40px] !py-xs !px-md cursor-pointer font-label text-label-md">
                Import CSV
                <input type="file" accept=".csv" className="hidden" onChange={handleCsvUpload} />
              </label>
            </div>

            <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <div>
                <label className="cm-label" htmlFor="money-kind">
                  Type
                </label>
                <select
                  id="money-kind"
                  className="cm-input"
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                >
                  <option value="expense">Expense</option>
                  <option value="bill">Bill / Subscription</option>
                  <option value="income">Salary / Income</option>
                </select>
              </div>
              <div>
                <label className="cm-label" htmlFor="money-amount">
                  Amount (₹)
                </label>
                <input
                  id="money-amount"
                  type="number"
                  min="1"
                  className="cm-input"
                  placeholder="e.g. 1500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div>
                <label className="cm-label" htmlFor="money-title">
                  Description
                </label>
                <input
                  id="money-title"
                  type="text"
                  className="cm-input"
                  placeholder="e.g. Broadband bill"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              {kind !== "income" && (
                <div>
                  <label className="cm-label" htmlFor="money-cat">
                    Category
                  </label>
                  <select
                    id="money-cat"
                    className="cm-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {kind === "bill" && (
                <div>
                  <label className="cm-label" htmlFor="money-due">
                    Due date
                  </label>
                  <input
                    id="money-due"
                    type="date"
                    className="cm-input"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <button type="submit" disabled={saving} className="cm-btn cm-btn-primary">
                  {saving ? "Saving…" : "Save entry"}
                </button>
              </div>
            </form>
          </section>

          {/* Transactions */}
          <section className="cm-card p-2xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">Transactions</h2>
            {loading ? (
              <p className="font-body text-body-md cm-muted">Loading entries…</p>
            ) : entries.length === 0 ? (
              <p className="font-body text-body-md cm-muted">
                No entries yet. Add an expense, bill, or salary above.
              </p>
            ) : (
              <div className="divide-y" style={{ "--tw-divide-opacity": 1 }}>
                {entries.map((entry) => (
                  <div key={entry.id} className="py-md flex items-center justify-between gap-md">
                    <div className="min-w-0">
                      <p className="font-label text-label-lg cm-text truncate">{entry.title}</p>
                      <p className="font-body text-body-md cm-muted">
                        {entry.category}
                        {entry.dueDate ? ` · Due ${entry.dueDate}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-md shrink-0">
                      <span
                        className={`font-mono font-bold cm-num ${
                          entry.kind === "income" ? "cm-success-ink" : "cm-text"
                        }`}
                      >
                        {entry.kind === "income" ? "+" : "-"}
                        {formatINR(entry.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry.id)}
                        aria-label={`Delete ${entry.title}`}
                        className="cm-muted hover:[color:var(--danger)]"
                      >
                        <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-2xl">
          {/* Tax Calendar */}
          <section className="cm-card p-2xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">Tax calendar</h2>
            <ul className="flex flex-col gap-sm">
              {TAX_CALENDAR.map((item) => (
                <li key={item.date} className="flex items-center justify-between gap-sm text-body-md">
                  <span className="cm-text">{item.label}</span>
                  <span className="font-mono text-label-sm cm-ink shrink-0">{item.date}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Financial Products */}
          <section className="cm-card p-2xl flex flex-col gap-md">
            <h2 className="font-headline text-headline-md font-bold cm-text">
              Financial products
            </h2>
            <p className="font-body text-body-md cm-muted">
              Compare high-interest savings accounts, zero-fee cards, and index funds on reputed
              platforms.
            </p>
            <a
              href="https://www.bankbazaar.com/"
              target="_blank"
              rel="noreferrer"
              className="cm-btn cm-btn-secondary w-full"
            >
              Compare on BankBazaar →
            </a>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}
