import React, { useMemo, useState } from "react";
import FinanceHeader from "./FinanceHeader";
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

  const monthlySummary = useMemo(
    () => calculateMonthlySummary(transactions, currentMonthKey),
    [transactions, currentMonthKey]
  );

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

  return (
    <div className="min-h-screen flex bg-light-bg text-light-text">
      {/* Sidebar Navigation */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-light-surface border-r border-light-border p-xl flex-col justify-between">
        <div className="flex flex-col gap-2xl">
          <div className="flex items-center gap-md px-sm">
            <div className="w-4xl h-4xl rounded-md bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-headline-sm">
              CM
            </div>
            <div>
              <p className="font-headline text-headline-sm text-light-text">CareerMitra</p>
              <p className="font-label text-label-sm text-light-text-muted">Young Pro</p>
            </div>
          </div>

          <nav aria-label="Main navigation">
            <ul className="flex flex-col gap-xs">
              {[
                { label: "Home", icon: "home", href: "#home" },
                { label: "Learn", icon: "school", href: "#learn" },
                { label: "Goals", icon: "flag", href: "#goals" },
                { label: "World", icon: "public", href: "#world" },
                { label: "Money", icon: "account_balance_wallet", href: "#money", active: true },
              ].map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    aria-current={item.active ? "page" : undefined}
                    className={`min-h-5xl px-md rounded-sm flex items-center gap-md ${
                      item.active
                        ? "bg-light-primary-soft text-light-on-primary-soft"
                        : "text-light-text-muted hover:bg-light-surface-2 hover:text-light-text"
                    }`}
                  >
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="font-label text-label-lg">{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <a
          href="#profile"
          className="min-h-5xl p-sm rounded-md border border-light-border bg-light-surface hover:border-light-primary flex items-center gap-md"
        >
          <div className="w-4xl h-4xl rounded-full bg-light-primary-soft text-light-on-primary-soft flex items-center justify-center font-headline text-headline-sm shrink-0">
            AM
          </div>
          <div className="min-w-0">
            <p className="font-label text-label-md text-light-text">Arjun Mehta</p>
            <p className="font-label text-label-sm text-light-text-muted">Young Pro</p>
          </div>
        </a>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <FinanceHeader
          onAddTransaction={() => {
            setEditingTx(null);
            setIsTxModalOpen(true);
          }}
          onImportCsv={() => setIsCsvModalOpen(true)}
        />

        <main className="flex-1 max-w-6xl w-full mx-auto px-xl lg:px-3xl py-2xl flex flex-col gap-2xl">
          {/* Sub-navigation Tabs */}
          <div
            role="tablist"
            aria-label="Money sections"
            className="flex items-center gap-sm border-b border-light-border overflow-x-auto"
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
                  className={`min-h-5xl px-lg font-label text-label-md whitespace-nowrap ${
                    selected
                      ? "border-b-2 border-light-primary text-light-primary"
                      : "text-light-text-muted hover:text-light-text"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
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
        </main>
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
    </div>
  );
}
