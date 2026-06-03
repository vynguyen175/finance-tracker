"use client";

import { useState, useEffect, useCallback } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
  BarChart, Bar,
} from "recharts";
import { Card } from "@/components/ui/card";
import { LoadingDots } from "@/components/ui/loading-dots";

interface SpendingMonth {
  month: string;
  total: number;
}

interface CategoryBreakdown {
  name: string;
  color: string;
  amount: number;
}

interface MonthComparison {
  name: string;
  color: string;
  current: number;
  previous: number;
}

interface TopMerchant {
  name: string;
  amount: number;
}

interface AnalyticsData {
  spendingOverTime: SpendingMonth[];
  categoryBreakdown: CategoryBreakdown[];
  monthComparison: MonthComparison[];
  topMerchants: TopMerchant[];
}

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonth(month: string): string {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(year, m - 1);
  return date.toLocaleDateString("en-CA", { month: "long", year: "numeric" });
}

function shiftMonth(month: string, offset: number): string {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(year, m - 1 + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatShortMonth(month: string): string {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(year, m - 1);
  return date.toLocaleDateString("en-CA", { month: "short" });
}

export default function AnalyticsPage() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/analytics?month=${month}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch {
      // Handle silently
    } finally {
      setIsLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="page-title">Analytics</h1>
        <LoadingDots />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-title">Analytics</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMonth(shiftMonth(month, -1))}
            className="rounded-lg p-2 text-gray-600 dark:text-dark-muted hover:bg-gray-100 dark:hover:bg-dark-surface dark:bg-dark-bg"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>
          <span className="text-sm font-medium text-gray-700 dark:text-dark-muted w-40 text-center">
            {formatMonth(month)}
          </span>
          <button
            onClick={() => setMonth(shiftMonth(month, 1))}
            className="rounded-lg p-2 text-gray-600 dark:text-dark-muted hover:bg-gray-100 dark:hover:bg-dark-surface dark:bg-dark-bg"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>
      </div>

      {/* Spending Over Time */}
      <Card>
        <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-dark-text">Spending Over Time</h2>
        {data.spendingOverTime.some((d) => d.total > 0) ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.spendingOverTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis
                dataKey="month"
                tickFormatter={formatShortMonth}
                tick={{ fontSize: 12, fill: "#71717a" }}
              />
              <YAxis
                tickFormatter={(v) => `$${v}`}
                tick={{ fontSize: 12, fill: "#71717a" }}
              />
              <Tooltip
                formatter={(value) => [`$${Number(value).toFixed(2)}`, "Spent"]}
                labelFormatter={(label) => formatMonth(String(label))}
              />
              <Line
                type="monotone"
                dataKey="total"
                stroke="#0d6efd"
                strokeWidth={2}
                dot={{ fill: "#0d6efd", r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="py-12 text-center text-sm text-gray-500 dark:text-dark-muted">No spending data yet.</p>
        )}
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-dark-text">Category Breakdown</h2>
          {data.categoryBreakdown.length > 0 ? (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="50%" height={220}>
                <PieChart>
                  <Pie
                    data={data.categoryBreakdown}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={2}
                  >
                    {data.categoryBreakdown.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `$${Number(value).toFixed(2)}`} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-2">
                {data.categoryBreakdown.slice(0, 6).map((cat) => (
                  <div key={cat.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="text-gray-700 dark:text-dark-muted">{cat.name}</span>
                    </div>
                    <span className="font-mono text-gray-900 dark:text-dark-text">${cat.amount.toFixed(0)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-gray-500 dark:text-dark-muted">No data for this month.</p>
          )}
        </Card>

        {/* Month vs Month */}
        <Card>
          <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-dark-text">vs Previous Month</h2>
          {data.monthComparison.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.monthComparison} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis type="number" tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11, fill: "#71717a" }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#71717a" }} width={80} />
                <Tooltip formatter={(value) => `$${Number(value).toFixed(2)}`} />
                <Bar dataKey="current" fill="#0d6efd" name="This month" radius={[0, 4, 4, 0]} />
                <Bar dataKey="previous" fill="#d4d4d8" name="Last month" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="py-12 text-center text-sm text-gray-500 dark:text-dark-muted">No data for comparison.</p>
          )}
        </Card>
      </div>

      {/* Top Merchants */}
      <Card>
        <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-dark-text">Top Merchants</h2>
        {data.topMerchants.length > 0 ? (
          <ResponsiveContainer width="100%" height={Math.max(200, data.topMerchants.length * 40)}>
            <BarChart data={data.topMerchants} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis type="number" tickFormatter={(v) => `$${v}`} tick={{ fontSize: 12, fill: "#71717a" }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#71717a" }} width={120} />
              <Tooltip formatter={(value) => `$${Number(value).toFixed(2)}`} />
              <Bar dataKey="amount" fill="#0d6efd" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="py-12 text-center text-sm text-gray-500 dark:text-dark-muted">No merchant data yet.</p>
        )}
      </Card>
    </div>
  );
}
