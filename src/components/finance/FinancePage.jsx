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
} from "../../services/finance/salariesService";
import {
  addNetWorthEntry,
  calculateNetWorthTotals,
  deleteNetWorthEntry,
  getNetWorthData,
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
  getTaxReminders,
  toggleTaxReminder,
} from "../../services/finance/taxService";
import { formatDateLabel, formatINR } from "../../services/finance/financeConstants";
import { downloadFinanceXlsx } from "../../services/finance/exportXlsx";

const TABS = [
  "Overview",
  "Spending",
  "Bills",
  "Salary & Savings",
  "Budgets & Goals",
  "Net Worth & Tax",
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
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const hasCurrent =
      transactions.some((t) => (t.date || "").slice(0, 7) === currentMonthKey) ||
      salaries.some((s) => (s.date || "").slice(0, 7) === currentMonthKey);
    return hasCurrent || (transactions.length === 0 && salaries.length === 0)
      ? currentMonthKey
      : "all";
  });

  const availableMonths = useMemo(() => {
    const months = new Set([currentMonthKey]);
    for (const t of transactions) {
      const m = (t.date || "").slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(m)) months.add(m);
    }
    for (const s of salaries) {
      const m = (s.date || "").slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(m)) months.add(m);
    }
    return Array.from(months).sort().reverse();
  }, [transactions, salaries, currentMonthKey]);

  const activeMonthKey = selectedMonth === "all" ? "" : selectedMonth;

  const monthlySummary = useMemo(() => {
    const base = calculateMonthlySummary(transactions, activeMonthKey);
    const salaryIncome = salaries.reduce((sum, s) => {
      if (activeMonthKey && (s.date || "").slice(0, 7) !== activeMonthKey) return sum;
      return sum + (Number(s.amount) || 0);
    }, 0);
    const income = base.income + salaryIncome;
    const savings = income - base.expense;
    const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;
    return { ...base, income, savings, savingsRate };
  }, [transactions, salaries, activeMonthKey]);

  const totalBudgetLimit = useMemo(
    () => budgets.reduce((sum, b) => sum + (Number(b.limit) || 0), 0),
    [budgets]
  );

  const budgetUtilizationPct =
    totalBudgetLimit > 0 ? Math.round((monthlySummary.expense / totalBudgetLimit) * 100) : 0;

  const netWorthTotals = useMemo(
    () => calculateNetWorthTotals(netWorthData),
    [netWorthData]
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

  const handleSaveTx = (txData) => {
    if (txData.id) {
      setTransactions(updateTransaction(txData.id, txData));
    } else {
      setTransactions(addTransaction(txData));
    }
    setIsTxModalOpen(false);
    setEditingTx(null);
  };

  const handleDeleteTx = (id) => setTransactions(deleteTransaction(id));

  const handleImportCsv = (items) => {
    setTransactions(importTransactionsBulk(items));
  };

  const handleChangeFy = (year) => {
    setFyStartYear(year);
    setTaxReminders(getTaxReminders(year));
  };

  const headerActions = (
    <div className="flex items-center gap-sm">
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
            <label className="flex items-center gap-xs pb-sm font-label text-label-sm cm-muted">
              <span>Period:</span>
              <select
                aria-label="Filter finance summary by month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="cm-surface border cm-border rounded-md px-sm py-xs font-label text-label-sm cm-text"
              >
                <option value="all">All time</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {m === currentMonthKey ? `${m} (This month)` : m}
                  </option>
                ))}
              </select>
            </label>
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
              />

              <SpendingCharts
                spendingByCategory={monthlySummary.byCategory}
                income={monthlySummary.income}
                expense={monthlySummary.expense}
              />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2xl">
                <BudgetOverview
                  budgets={budgets}
                  spendingByCategory={monthlySummary.byCategory}
                />
                <TransactionList
                  title="Recent transactions"
                  transactions={transactions}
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
              />
              <TransactionList
                title="All transactions"
                transactions={transactions}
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
              onUpdate={(id, u) => setBills(updateBill(id, u))}
              onDelete={(id) => setBills(deleteBill(id))}
            />
          )}

          {activeTab === "Salary & Savings" && (
            <SalarySavingsSection
              salaries={salaries}
              onAddSalary={(s) => setSalaries(addSalary(s))}
              onDeleteSalary={(id) => setSalaries(deleteSalary(id))}
              monthlyIncome={monthlySummary.income}
              monthlyExpense={monthlySummary.expense}
              monthlySavings={monthlySummary.savings}
              savingsRate={monthlySummary.savingsRate}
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
                onUpdate={(id, u) => setGoals(updateGoal(id, u))}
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
              />
              <TaxCalendarSection
                fyStartYear={fyStartYear}
                onChangeFy={handleChangeFy}
                reminders={taxReminders}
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
