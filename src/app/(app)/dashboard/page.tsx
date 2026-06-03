"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { DashboardSkeleton } from "@/components/ui/skeleton";

interface Category {
  id: string;
  name: string;
  color: string;
}

interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: string;
  category: Category | null;
}

interface RecurringItem {
  description: string;
  amount: number;
  frequency: string;
  lastDate: string;
  count: number;
}

interface BudgetSummary {
  id: string;
  monthlyLimit: number;
  category: Category;
  spent: number;
}

interface Alert {
  id: string;
  type: string;
  title: string;
  message: string;
  createdAt: string;
}

interface DashboardData {
  totalExpenses: number;
  totalIncome: number;
  net: number;
  recentTransactions: Transaction[];
  budgets: BudgetSummary[];
  alerts: Alert[];
}



export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [recurring, setRecurring] = useState<RecurringItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await fetch("/api/dashboard");
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch {
        // Handle silently
      } finally {
        setIsLoading(false);
      }
    }
    fetchDashboard();
    async function fetchRecurring() {
      try {
        const res = await fetch("/api/recurring");
        if (res.ok) {
          const json = await res.json();
          setRecurring(json.recurring);
        }
      } catch {}
    }
    fetchRecurring();
  }, []);

  async function dismissAlert(id: string) {
    try {
      const res = await fetch(`/api/alerts/${id}`, { method: "PATCH" });
      if (res.ok && data) {
        setData({
          ...data,
          alerts: data.alerts.filter((a) => a.id !== id),
        });
      }
    } catch {
      // Handle silently
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (!data) return null;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-dark-text tracking-tight">Dashboard</h1>

      {/* Stats bar - horizontal like Investopedia ticker */}
      <div className="mt-6 flex flex-wrap items-center gap-6 md:gap-8 border-b border-gray-200 dark:border-dark-border pb-5">
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-dark-muted">Spent</p>
          <p className="mt-1 text-xl font-bold text-gray-900 dark:text-dark-text tabular-nums">${data.totalExpenses.toFixed(2)}</p>
        </div>
        <div className="h-8 w-px bg-gray-200 dark:bg-dark-border" />
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-dark-muted">Income</p>
          <p className="mt-1 text-xl font-bold text-gray-900 dark:text-dark-text tabular-nums">${data.totalIncome.toFixed(2)}</p>
        </div>
        <div className="h-8 w-px bg-gray-200 dark:bg-dark-border" />
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-dark-muted">Net</p>
          <p className={`mt-1 text-xl font-bold tabular-nums ${data.net >= 0 ? "text-green-600" : "text-red-600"}`}>
            {data.net >= 0 ? "+" : "-"}${Math.abs(data.net).toFixed(2)}
          </p>
        </div>
      </div>

      {/* Alerts */}
      {data.alerts.length > 0 ? (
        <div className="mt-6">
          {data.alerts.map((alert) => (
            <div
              key={alert.id}
              className="flex items-start justify-between border-b border-gray-100 dark:border-dark-border py-3"
            >
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-dark-text">{alert.title}</p>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-dark-muted">{alert.message}</p>
              </div>
              <button
                onClick={() => dismissAlert(alert.id)}
                className="ml-4 shrink-0 text-gray-400 dark:text-dark-muted hover:text-gray-600 dark:text-dark-muted"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {/* Main content: magazine layout */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left column - Recent Transactions (takes 2 cols) */}
        <div className="md:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 dark:text-dark-text">
              <span className="border-b-2 border-[#0d6efd] pb-1">Recent Transactions</span>
            </h2>
            <Link href="/transactions" className="text-sm text-[#0d6efd] hover:underline">
              View all &rarr;
            </Link>
          </div>

          {data.recentTransactions.length > 0 ? (
            <div className="mt-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-dark-border">
                    <th className="pb-2 text-left text-xs uppercase tracking-wide text-gray-500 dark:text-dark-muted font-medium">Date</th>
                    <th className="pb-2 text-left text-xs uppercase tracking-wide text-gray-500 dark:text-dark-muted font-medium">Description</th>
                    <th className="pb-2 text-right text-xs uppercase tracking-wide text-gray-500 dark:text-dark-muted font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentTransactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-gray-100 dark:border-dark-border">
                      <td className="py-3 text-gray-500 dark:text-dark-muted whitespace-nowrap">
                        {new Date(tx.date).toLocaleDateString("en-CA")}
                      </td>
                      <td className="py-3 text-gray-900 dark:text-dark-text">{tx.description}</td>
                      <td className={`py-3 text-right font-mono ${
                        Number(tx.amount) < 0 ? "text-red-600" : "text-green-600"
                      }`}>
                        {Number(tx.amount) < 0 ? "-" : "+"}${Math.abs(Number(tx.amount)).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-4 py-12 text-center border border-gray-200 dark:border-dark-border rounded">
              <p className="text-gray-500 dark:text-dark-muted">No transactions yet.</p>
              <Link href="/import" className="mt-2 inline-block text-sm text-[#0d6efd] hover:underline">
                Import your first CSV &rarr;
              </Link>
            </div>
          )}
        </div>

        {/* Right sidebar - Budgets */}
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 dark:text-dark-text">
              <span className="border-b-2 border-[#0d6efd] pb-1">Budgets</span>
            </h2>
            <Link href="/budgets" className="text-sm text-[#0d6efd] hover:underline">
              View all &rarr;
            </Link>
          </div>

          {data.budgets.length > 0 ? (
            <div className="mt-4 space-y-4">
              {data.budgets.map((budget) => {
                const percentage = Math.min((budget.spent / budget.monthlyLimit) * 100, 100);
                return (
                  <div key={budget.id} className="border-b border-gray-100 dark:border-dark-border pb-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-semibold text-gray-900 dark:text-dark-text">{budget.category.name}</span>
                      <span className="text-xs text-gray-500 dark:text-dark-muted">
                        ${budget.spent.toFixed(0)} / ${budget.monthlyLimit.toFixed(0)}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-dark-bg">
                      <div
                        className={`h-full rounded-full ${
                          percentage >= 100 ? "bg-red-500" : percentage >= 80 ? "bg-orange-500" : "bg-[#0d6efd]"
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 py-8 text-center">
              <p className="text-sm text-gray-500 dark:text-dark-muted">No budgets set.</p>
              <Link href="/budgets" className="mt-1 inline-block text-sm text-[#0d6efd] hover:underline">
                Set a budget &rarr;
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Recurring Transactions */}
      {recurring.length > 0 ? (
        <div className="mt-8">
          <h2 className="text-lg font-bold text-gray-900 dark:text-dark-text">
            <span className="border-b-2 border-[#0d6efd] pb-1">Recurring Transactions</span>
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-dark-border">
                  <th className="pb-2 text-left text-xs uppercase tracking-wide text-gray-500 dark:text-dark-muted font-medium">Merchant</th>
                  <th className="pb-2 text-right text-xs uppercase tracking-wide text-gray-500 dark:text-dark-muted font-medium">Amount</th>
                  <th className="pb-2 text-left text-xs uppercase tracking-wide text-gray-500 dark:text-dark-muted font-medium">Frequency</th>
                  <th className="pb-2 text-right text-xs uppercase tracking-wide text-gray-500 dark:text-dark-muted font-medium">Occurrences</th>
                </tr>
              </thead>
              <tbody>
                {recurring.map((r) => (
                  <tr key={r.description} className="border-b border-gray-100 dark:border-dark-border">
                    <td className="py-3 text-gray-900 dark:text-dark-text">{r.description}</td>
                    <td className="py-3 text-right font-mono text-red-600">${r.amount.toFixed(2)}</td>
                    <td className="py-3">
                      <span className="inline-block rounded-full bg-gray-100 dark:bg-dark-bg px-2.5 py-0.5 text-xs font-medium text-gray-700 dark:text-dark-muted capitalize">
                        {r.frequency}
                      </span>
                    </td>
                    <td className="py-3 text-right text-gray-500 dark:text-dark-muted">{r.count}x</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
