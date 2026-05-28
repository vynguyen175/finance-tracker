"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";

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

const alertIcons: Record<string, string> = {
  spending_spike: "trending-up",
  new_merchant: "store",
  budget_warning: "alert-triangle",
  unusual_transaction: "alert-circle",
};

const alertColors: Record<string, string> = {
  spending_spike: "border-orange-200 bg-orange-50",
  new_merchant: "border-blue-200 bg-blue-50",
  budget_warning: "border-red-200 bg-red-50",
  unusual_transaction: "border-amber-200 bg-amber-50",
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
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
    return (
      <div className="flex items-center justify-center py-12">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-zinc-900">Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card padding="sm">
          <div className="p-2">
            <p className="text-sm text-zinc-500">Spent this month</p>
            <p className="mt-1 text-2xl font-bold text-red-600">
              ${data.totalExpenses.toFixed(2)}
            </p>
          </div>
        </Card>
        <Card padding="sm">
          <div className="p-2">
            <p className="text-sm text-zinc-500">Income this month</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">
              ${data.totalIncome.toFixed(2)}
            </p>
          </div>
        </Card>
        <Card padding="sm">
          <div className="p-2">
            <p className="text-sm text-zinc-500">Net</p>
            <p className={`mt-1 text-2xl font-bold ${data.net >= 0 ? "text-emerald-600" : "text-red-600"}`}>
              {data.net >= 0 ? "+" : "-"}${Math.abs(data.net).toFixed(2)}
            </p>
          </div>
        </Card>
      </div>

      {/* Alerts */}
      {data.alerts.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-900">Alerts</h2>
          {data.alerts.map((alert) => (
            <div
              key={alert.id}
              className={`flex items-start justify-between rounded-lg border p-4 ${alertColors[alert.type] ?? "border-zinc-200 bg-zinc-50"}`}
            >
              <div>
                <p className="font-medium text-zinc-900">{alert.title}</p>
                <p className="mt-1 text-sm text-zinc-600">{alert.message}</p>
              </div>
              <button
                onClick={() => dismissAlert(alert.id)}
                className="ml-4 shrink-0 rounded p-1 text-zinc-400 hover:text-zinc-600"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-6">
        {/* Budget Overview */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-zinc-900">Budgets</h2>
            <Link href="/budgets" className="text-sm text-emerald-600 hover:text-emerald-700">
              View all
            </Link>
          </div>
          {data.budgets.length > 0 ? (
            <Card padding="sm">
              <div className="divide-y divide-zinc-100">
                {data.budgets.map((budget) => {
                  const percentage = Math.min((budget.spent / budget.monthlyLimit) * 100, 100);
                  return (
                    <div key={budget.id} className="flex items-center gap-3 px-2 py-3">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: budget.category.color }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between text-sm">
                          <span className="text-zinc-900">{budget.category.name}</span>
                          <span className="font-mono text-zinc-500">
                            ${budget.spent.toFixed(0)} / ${budget.monthlyLimit.toFixed(0)}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className={`h-full rounded-full ${
                              percentage >= 100 ? "bg-red-500" : percentage >= 80 ? "bg-orange-500" : "bg-emerald-500"
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ) : (
            <Card>
              <p className="text-center text-sm text-zinc-500">No budgets set.</p>
              <div className="mt-2 text-center">
                <Link href="/budgets" className="text-sm text-emerald-600 hover:text-emerald-700">
                  Set a budget
                </Link>
              </div>
            </Card>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-zinc-900">Recent Transactions</h2>
            <Link href="/transactions" className="text-sm text-emerald-600 hover:text-emerald-700">
              View all
            </Link>
          </div>
          {data.recentTransactions.length > 0 ? (
            <Card padding="sm">
              <div className="divide-y divide-zinc-100">
                {data.recentTransactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between px-2 py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      {tx.category ? (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: tx.category.color }}
                        />
                      ) : (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-zinc-300" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm text-zinc-900">{tx.description}</p>
                        <p className="text-xs text-zinc-500">
                          {new Date(tx.date).toLocaleDateString("en-CA")}
                        </p>
                      </div>
                    </div>
                    <span className={`shrink-0 font-mono text-sm ${
                      Number(tx.amount) < 0 ? "text-red-600" : "text-emerald-600"
                    }`}>
                      {Number(tx.amount) < 0 ? "-" : "+"}${Math.abs(Number(tx.amount)).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card>
              <p className="text-center text-sm text-zinc-500">No transactions yet.</p>
              <div className="mt-2 text-center">
                <Link href="/import" className="text-sm text-emerald-600 hover:text-emerald-700">
                  Import CSV
                </Link>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
