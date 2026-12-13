import React, { useMemo, useState } from "react";
import AppShell from "../AppShell";
import FinanceSummary from "./FinanceSummary";
import BudgetOverview from "./BudgetOverview";
import TransactionList from "./TransactionList";
import TransactionModal from "./TransactionModal";
import SpendingCharts from "./SpendingCharts";
import CsvImportModal from "./CsvImportModal";
import BillsSection from "./BillsSection";
import SalarySavingsSection from "./SalarySavingsSection";
import BudgetsSection from "./BudgetsSection";
import NetWorthSection from "./NetWorthSection";
import GoalsSection from "./GoalsSection";
import TaxCalendarSection from "./TaxCalendarSection";

import {
  addTransaction,
  calculateMonthlySummary,
  deleteTransaction,
  getTransactions,
  importTransactionsBulk,
  updateTransaction,
} from "../../services/finance/transactionsService";
import {
  addBill,
  advanceBillDueDate,
  deleteBill,
  getBills,
  getBillStatus,
  updateBill,
} from "../../services/finance/billsService";
import {
  deleteBudget,
  getBudgets,
  upsertBudget,
} from "../../services/finance/budgetsService";
import {
  addSalary,
  deleteSalary,
  getSalaries,
  saveSalaries,
} from "../../services/finance/salariesService";
import {
  addNetWorthEntry,
  adjustSyncedAssetBalance,
  calculateNetWorthTotals,
  deleteNetWorthEntry,
  getNetWorthData,
  toggleAssetCashflowSync,
} from "../../services/finance/netWorthService";
import {
  addGoal,
  deleteGoal,
  getGoals,
  updateGoal,
} from "../../services/finance/goalsService";
import {
  addTaxReminder,
  deleteTaxReminder,
  getFyAnnualIncome,
  getTaxReminders,
  toggleTaxReminder,
} from "../../services/finance/taxService";
import { formatDateLabel, formatINR, getTodayISO } from "../../services/finance/financeConstants";
import { downloadFinanceXlsx } from "../../services/finance/exportXlsx";

const TABS = [
  "Overview",
  "Spending",
  "Bills",
  "Salary & Savings",
  "Budgets & Goals",
  "Net Worth & Tax",
];

const MONTH_OPTIONS = [
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

export default function FinancePage() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [transactions, setTransactions] = useState(() => getTransactions());
  const [bills, setBills] = useState(() => getBills());
  const [budgets, setBudgets] = useState(() => getBudgets());
  const [salaries, setSalaries] = useState(() => getSalaries());
  const [netWorthData, setNetWorthData] = useState(() => getNetWorthData());
  const [goals, setGoals] = useState(() => getGoals());
  const [fyStartYear, setFyStartYear] = useState(2026);
  const [taxReminders, setTaxReminders] = useState(() => getTaxReminders(2026));

  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);

  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const currentYear = currentMonthKey.slice(0, 4);
  const currentMonthNum = currentMonthKey.slice(5, 7);

  const hasCurrentMonthData =
    transactions.some((t) => (t.date || "").slice(0, 7) === currentMonthKey) ||
    salaries.some((s) => (s.date || "").slice(0, 7) === currentMonthKey);
  const defaultToCurrent = hasCurrentMonthData || (transactions.length === 0 && salaries.length === 0);

  const [selectedYear, setSelectedYear] = useState(() => (defaultToCurrent ? currentYear : "all"));
  const [selectedMonth, setSelectedMonth] = useState(() => (defaultToCurrent ? currentMonthNum : "all"));

  const availableYears = useMemo(() => {
    const years = new Set([currentYear]);
    for (const t of transactions) {
      const y = (t.date || "").slice(0, 4);
      if (/^\d{4}$/.test(y)) years.add(y);
    }
    for (const s of salaries) {
      const y = (s.date || "").slice(0, 4);
      if (/^\d{4}$/.test(y)) years.add(y);
    }
    return Array.from(years).sort().reverse();
  }, [transactions, salaries, currentYear]);

  const isAllTime = selectedYear === "all" && selectedMonth === "all";

  const periodLabel = useMemo(() => {
    if (isAllTime) return "All time";
    const monthName = MONTH_OPTIONS.find((m) => m.value === selectedMonth)?.label;
    if (monthName && selectedYear !== "all") return `${monthName} ${selectedYear}`;
    if (selectedYear !== "all") return selectedYear;
    return monthName || "selected period";
  }, [isAllTime, selectedYear, selectedMonth]);

  const matchesPeriod = (dateStr) => {
    if (isAllTime) return true;
    const y = (dateStr || "").slice(0, 4);
    const m = (dateStr || "").slice(5, 7);
    if (selectedYear !== "all" && y !== selectedYear) return false;
    if (selectedMonth !== "all" && m !== selectedMonth) return false;
    return true;
  };

  const periodTransactions = useMemo(
    () => transactions.filter((t) => matchesPeriod(t.date)),
    [transactions, selectedYear, selectedMonth]
  );

  const periodSalaries = useMemo(
    () => salaries.filter((s) => matchesPeriod(s.date)),
    [salaries, selectedYear, selectedMonth]
  );

  const monthlySummary = useMemo(() => {
    const base = calculateMonthlySummary(periodTransactions, "");
    const txIds = new Set(transactions.map((t) => t.id));
    const unlinkedSalaryIncome = periodSalaries.reduce((sum, s) => {
      if (s.txId && txIds.has(s.txId)) return sum;
      return sum + (Number(s.amount) || 0);
    }, 0);
    const income = base.income + unlinkedSalaryIncome;
    const savings = income - base.expense;
    const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;
    return { ...base, income, savings, savingsRate };
  }, [periodTransactions, periodSalaries, transactions]);

  const totalBudgetLimit = useMemo(
    () => budgets.reduce((sum, b) => sum + (Number(b.limit) || 0), 0),
    [budgets]
  );

  const budgetUtilizationPct =
    totalBudgetLimit > 0 ? Math.round((monthlySummary.expense / totalBudgetLimit) * 100) : 0;

  const netWorthTotals = useMemo(
    () => calculateNetWorthTotals(netWorthData, bills),
    [netWorthData, bills]
  );

  const fyAnnualIncome = useMemo(
    () => getFyAnnualIncome(transactions, salaries, fyStartYear),
    [transactions, salaries, fyStartYear]
  );

  const goalProgressPct = useMemo(() => {
    const totalTarget = goals.reduce((s, g) => s + (Number(g.targetAmount) || 0), 0);
    const totalSaved = goals.reduce((s, g) => s + (Number(g.currentAmount) || 0), 0);
    return totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
  }, [goals]);

  const upcomingBills = useMemo(
    () => bills.filter((b) => !b.paid).slice(0, 4),
    [bills]
  );

  const txCashflowDelta = (tx) => {
    if (!tx || tx.type === "transfer") return 0;
    const amt = Number(tx.amount) || 0;
    return tx.type === "income" ? amt : -amt;
  };

  const handleSaveTx = (txData) => {
    if (txData.id) {
      const oldTx = transactions.find((t) => t.id === txData.id);
      const updatedTxs = updateTransaction(txData.id, txData);
      setTransactions(updatedTxs);
      const balanceDiff = txCashflowDelta(txData) - txCashflowDelta(oldTx);
      if (balanceDiff !== 0) {
        setNetWorthData(adjustSyncedAssetBalance(balanceDiff));
      }
      const linkedSalary = salaries.find((s) => s.txId === txData.id);
      if (linkedSalary) {
        if (txData.type === "income" && txData.category === "Salary") {
          setSalaries(
            saveSalaries(
              salaries.map((s) =>
                s.id === linkedSalary.id
                  ? { ...s, amount: Number(txData.amount), date: txData.date, description: txData.description }
                  : s
              )
            )
          );
        } else {
          setSalaries(deleteSalary(linkedSalary.id));
        }
      } else if (txData.type === "income" && txData.category === "Salary") {
        setSalaries(
          addSalary({
            amount: txData.amount,
            date: txData.date,
            description: txData.description,
            txId: txData.id,
          })
        );
      }
    } else {
      const updatedTxs = addTransaction(txData);
      setTransactions(updatedTxs);
      const delta = txCashflowDelta(txData);
      if (delta !== 0) {
        setNetWorthData(adjustSyncedAssetBalance(delta));
      }
      const createdTx = updatedTxs[0];
      if (createdTx && txData.type === "income" && txData.category === "Salary") {
        setSalaries(
          addSalary({
            amount: txData.amount,
            date: txData.date,
            description: txData.description,
            txId: createdTx.id,
          })
        );
      }
    }
    setIsTxModalOpen(false);
    setEditingTx(null);
  };

  const handleDeleteTx = (id) => {
    const oldTx = transactions.find((t) => t.id === id);
    setTransactions(deleteTransaction(id));
    const delta = -txCashflowDelta(oldTx);
    if (delta !== 0) {
      setNetWorthData(adjustSyncedAssetBalance(delta));
    }
    const linkedSalary = salaries.find((s) => s.txId === id);
    if (linkedSalary) {
      setSalaries(deleteSalary(linkedSalary.id));
    }
  };

  const handleAddSalary = (salaryData) => {
    const amt = Number(salaryData.amount);
    const updatedTxs = addTransaction({
      type: "income",
      category: "Salary",
      amount: amt,
      date: salaryData.date,
      description: salaryData.description,
    });
    setTransactions(updatedTxs);
    setNetWorthData(adjustSyncedAssetBalance(amt));
    const createdTx = updatedTxs[0];
    setSalaries(addSalary({ ...salaryData, txId: createdTx?.id }));
  };

  const handleDeleteSalary = (id) => {
    const target = salaries.find((s) => s.id === id);
    setSalaries(deleteSalary(id));
    if (target?.txId) {
      const oldTx = transactions.find((t) => t.id === target.txId);
      setTransactions(deleteTransaction(target.txId));
      const delta = -txCashflowDelta(oldTx);
      if (delta !== 0) {
        setNetWorthData(adjustSyncedAssetBalance(delta));
      }
    }
  };

  const handleUpdateBill = (id, updates) => {
    const existing = bills.find((b) => b.id === id);
    if (!existing) return;

    if (updates.paid === true && !existing.paid) {
      const today = getTodayISO();
      const billAmount = Number(existing.amount) || 0;
      const updatedTxs = addTransaction({
        type: "expense",
        category: existing.category || "Utilities",
        amount: billAmount,
        date: today,
        description: `${existing.name} (Bill payment)`,
        billId: existing.id,
      });
      setTransactions(updatedTxs);
      setNetWorthData(adjustSyncedAssetBalance(-billAmount));
      const createdTx = updatedTxs[0];

      if (existing.frequency && existing.frequency !== "one-time") {
        setBills(
          updateBill(id, {
            paid: false,
            dueDate: advanceBillDueDate(existing.dueDate, existing.frequency),
            lastPaidDate: today,
          })
        );
      } else {
        setBills(
          updateBill(id, {
            paid: true,
            lastPaidDate: today,
            lastPaidTxId: createdTx?.id || null,
          })
        );
      }
      return;
    }

    if (updates.paid === false && existing.paid) {
      if (existing.lastPaidTxId) {
        const oldTx = transactions.find((t) => t.id === existing.lastPaidTxId);
        setTransactions(deleteTransaction(existing.lastPaidTxId));
        const delta = -txCashflowDelta(oldTx);
        if (delta !== 0) {
          setNetWorthData(adjustSyncedAssetBalance(delta));
        }
      }
      setBills(updateBill(id, { paid: false, lastPaidTxId: null }));
      return;
    }

    setBills(updateBill(id, updates));
  };

  const handleAllocateGoal = (id, updates) => {
    const existing = goals.find((g) => g.id === id);
    setGoals(updateGoal(id, updates));
    if (existing && updates.currentAmount != null) {
      const delta = Number(updates.currentAmount) - (Number(existing.currentAmount) || 0);
      if (delta > 0) {
        setTransactions(
          addTransaction({
            type: "transfer",
            category: "Investments",
            amount: delta,
            date: getTodayISO(),
            description: `Savings allocation: ${existing.name}`,
          })
        );
      }
    }
  };

  const handleImportCsv = (items) => {
    const beforeIds = new Set(transactions.map((t) => t.id));
    const updatedTxs = importTransactionsBulk(items);
    setTransactions(updatedTxs);
    const addedDelta = updatedTxs
      .filter((t) => !beforeIds.has(t.id))
      .reduce((sum, t) => sum + txCashflowDelta(t), 0);
    if (addedDelta !== 0) {
      setNetWorthData(adjustSyncedAssetBalance(addedDelta));
    }
  };

  const handleChangeFy = (year) => {
    setFyStartYear(year);
    setTaxReminders(getTaxReminders(year));
  };

  const headerActions = (
    <div className="flex items-center gap-sm">
      <button
        type="button"
        onClick={() => setIsCsvModalOpen(true)}
        className="cm-btn cm-btn-secondary !min-h-10 !px-md !py-sm !text-label-md"
      >
        <span className="material-symbols-outlined text-headline-md" aria-hidden="true">upload_file</span>
        <span className="hidden sm:inline">Import CSV</span>
      </button>
      <button
        type="button"
        onClick={() => downloadFinanceXlsx(transactions)}
        className="cm-btn cm-btn-secondary !min-h-10 !px-md !py-sm !text-label-md"
      >
        <span className="material-symbols-outlined text-headline-md" aria-hidden="true">download</span>
        <span className="hidden sm:inline">Export XLSX</span>
      </button>
      <button
        type="button"
        onClick={() => {
          setEditingTx(null);
          setIsTxModalOpen(true);
        }}
        className="cm-btn cm-btn-primary !min-h-10 !px-lg !py-sm !text-label-md"
      >
        <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
          add
        </span>
        <span>Add transaction</span>
      </button>
    </div>
  );

  return (
    <AppShell
      active="finance"
      headerTitle="Finance"
      headerSubtitle="Clear numbers, no guesswork"
      headerRight={headerActions}
    >
      <div className="flex flex-col gap-2xl">
          {/* Sub-navigation Tabs + Month Filter */}
          <div className="flex flex-wrap items-center justify-between gap-md border-b cm-border">
            <div
              role="tablist"
              aria-label="Finance sections"
              className="cm-finance-tabs flex items-center gap-sm overflow-x-auto"
            >
            {TABS.map((tab) => {
              const selected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab)}
                  className={`cm-finance-tab flex-none min-h-[44px] px-lg font-label text-label-md whitespace-nowrap transition-colors ${
                    selected
                      ? "border-b-2 border-[color:var(--primary)] cm-ink font-semibold"
                      : "cm-muted hover:cm-text"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
            </div>
            <div className="flex flex-wrap items-center gap-sm pb-sm">
              <label className="flex items-center gap-xs font-label text-label-sm cm-muted">
                <span>Year</span>
                <select
                  aria-label="Filter finance summary by year"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="cm-surface border cm-border rounded-md px-sm py-xs font-label text-label-sm cm-text"
                >
                  <option value="all">All years</option>
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-xs font-label text-label-sm cm-muted">
                <span>Month</span>
                <select
                  aria-label="Filter finance summary by month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="cm-surface border cm-border rounded-md px-sm py-xs font-label text-label-sm cm-text"
                >
                  <option value="all">All months</option>
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                aria-pressed={isAllTime}
                onClick={() => {
                  setSelectedYear("all");
                  setSelectedMonth("all");
                }}
                className={`rounded-md px-md py-xs font-label text-label-sm border transition-colors ${
                  isAllTime
                    ? "cm-primary-soft cm-ink border-[color:var(--primary)] font-semibold"
                    : "cm-surface cm-border cm-muted hover:cm-text"
                }`}
              >
                All time
              </button>
            </div>
          </div>

          {activeTab === "Overview" && (
            <>
              <FinanceSummary
                income={monthlySummary.income}
                expense={monthlySummary.expense}
                savings={monthlySummary.savings}
                savingsRate={monthlySummary.savingsRate}
                budgetUtilizationPct={budgetUtilizationPct}
                totalBudgetLimit={totalBudgetLimit}
                netWorth={netWorthTotals.netWorth}
                goalProgressPct={goalProgressPct}
                goalCount={goals.length}
                periodLabel={periodLabel}
              />

              <SpendingCharts
                spendingByCategory={monthlySummary.byCategory}
                income={monthlySummary.income}
                expense={monthlySummary.expense}
                periodLabel={periodLabel}
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2xl">
                <BudgetOverview
                  budgets={budgets}
                  spendingByCategory={monthlySummary.byCategory}
                />
                <TransactionList
                  title={`Recent transactions (${periodLabel})`}
                  transactions={periodTransactions}
                  limit={5}
                  onEdit={(tx) => {
                    setEditingTx(tx);
                    setIsTxModalOpen(true);
                  }}
                  onDelete={handleDeleteTx}
                />
              </div>

              <section className="bg-light-surface border border-light-border rounded-md p-2xl flex flex-col gap-md shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-headline-md text-light-text">Upcoming bills</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("Bills")}
                    className="font-label text-label-md text-light-primary hover:underline"
                  >
                    Manage all
                  </button>
                </div>
                {upcomingBills.length === 0 ? (
                  <p className="font-body text-body-md text-light-text-muted">
                    All bills are paid!
                  </p>
                ) : (
                  <div className="divide-y divide-light-border">
                    {upcomingBills.map((bill) => {
                      const status = getBillStatus(bill);
                      return (
                        <div key={bill.id} className="py-sm flex items-center justify-between gap-md">
                          <div>
                            <p className="font-body text-body-md text-light-text">{bill.name}</p>
                            <p className="font-label text-label-sm text-light-text-muted">
                              Due {formatDateLabel(bill.dueDate)} ·{" "}
                              <span className={status === "overdue" ? "text-danger" : ""}>
                                {status}
                              </span>
                            </p>
                          </div>
                          <span className="font-mono text-mono-md text-light-text tabular-nums">
                            {formatINR(bill.amount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === "Spending" && (
            <>
              <SpendingCharts
                spendingByCategory={monthlySummary.byCategory}
                income={monthlySummary.income}
                expense={monthlySummary.expense}
                periodLabel={periodLabel}
              />
              <TransactionList
                title={`All transactions (${periodLabel})`}
                transactions={periodTransactions}
                showFilters
                onEdit={(tx) => {
                  setEditingTx(tx);
                  setIsTxModalOpen(true);
                }}
                onDelete={handleDeleteTx}
              />
            </>
          )}

          {activeTab === "Bills" && (
            <BillsSection
              bills={bills}
              onAdd={(b) => setBills(addBill(b))}
              onUpdate={handleUpdateBill}
              onDelete={(id) => setBills(deleteBill(id))}
            />
          )}

          {activeTab === "Salary & Savings" && (
            <SalarySavingsSection
              salaries={periodSalaries}
              onAddSalary={handleAddSalary}
              onDeleteSalary={handleDeleteSalary}
              monthlyIncome={monthlySummary.income}
              monthlyExpense={monthlySummary.expense}
              monthlySavings={monthlySummary.savings}
              savingsRate={monthlySummary.savingsRate}
              goals={goals}
              onUpdateGoal={handleAllocateGoal}
              onGoToGoals={() => setActiveTab("Budgets & Goals")}
              periodLabel={periodLabel}
            />
          )}

          {activeTab === "Budgets & Goals" && (
            <div className="flex flex-col gap-3xl">
              <BudgetsSection
                budgets={budgets}
                spendingByCategory={monthlySummary.byCategory}
                onUpsert={(b) => setBudgets(upsertBudget(b))}
                onDelete={(id) => setBudgets(deleteBudget(id))}
              />
              <GoalsSection
                goals={goals}
                monthlySavingsPace={Math.max(0, monthlySummary.savings)}
                onAdd={(g) => setGoals(addGoal(g))}
                onUpdate={handleAllocateGoal}
                onDelete={(id) => setGoals(deleteGoal(id))}
              />
            </div>
          )}

          {activeTab === "Net Worth & Tax" && (
            <div className="flex flex-col gap-3xl">
              <NetWorthSection
                data={netWorthData}
                totals={netWorthTotals}
                onAdd={(kind, entry) => setNetWorthData(addNetWorthEntry(kind, entry))}
                onDelete={(kind, id) => setNetWorthData(deleteNetWorthEntry(kind, id))}
                onToggleCashflowSync={(id) => setNetWorthData(toggleAssetCashflowSync(id))}
              />
              <TaxCalendarSection
                fyStartYear={fyStartYear}
                onChangeFy={handleChangeFy}
                reminders={taxReminders}
                annualIncome={fyAnnualIncome}
                onAddReminder={(r) => setTaxReminders(addTaxReminder(fyStartYear, r))}
                onToggleReminder={(id) => setTaxReminders(toggleTaxReminder(fyStartYear, id))}
                onDeleteReminder={(id) => setTaxReminders(deleteTaxReminder(fyStartYear, id))}
              />
            </div>
          )}
      </div>

      <TransactionModal
        isOpen={isTxModalOpen}
        initialTransaction={editingTx}
        onClose={() => {
          setIsTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTx}
      />

      <CsvImportModal
        isOpen={isCsvModalOpen}
        existingTransactions={transactions}
        onClose={() => setIsCsvModalOpen(false)}
        onImport={handleImportCsv}
      />
    </AppShell>
  );
}
