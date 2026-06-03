"use client";

import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LoadingDots } from "@/components/ui/loading-dots";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";

interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
}

interface Budget {
  id: string;
  month: string;
  monthlyLimit: number;
  category: Category;
  spent: number;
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

function getProgressColor(percentage: number): string {
  if (percentage >= 100) return "bg-red-500";
  if (percentage >= 80) return "bg-orange-500";
  if (percentage >= 50) return "bg-yellow-500";
  return "bg-blue-500";
}

export default function BudgetsPage() {
  const { toast } = useToast();
  const [month, setMonth] = useState(getCurrentMonth());
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCategoryId, setNewCategoryId] = useState("");
  const [newLimit, setNewLimit] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLimit, setEditLimit] = useState("");

  const fetchBudgets = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/budgets?month=${month}`);
      if (res.ok) {
        const data = await res.json();
        setBudgets(data.budgets);
      }
    } catch {
      // Handle silently
    } finally {
      setIsLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await fetch("/api/categories");
        if (res.ok) {
          const data = await res.json();
          setCategories(data.categories);
        }
      } catch {
        // Non-critical
      }
    }
    fetchCategories();
  }, []);

  async function handleAddBudget() {
    if (!newCategoryId || !newLimit) return;

    try {
      const res = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: newCategoryId,
          monthlyLimit: parseFloat(newLimit),
          month,
        }),
      });

      if (res.ok) {
        toast("Budget added");
        setShowAddForm(false);
        setNewCategoryId("");
        setNewLimit("");
        fetchBudgets();
      } else {
        toast("Failed to add budget", "error");
      }
    } catch {
      toast("Something went wrong", "error");
    }
  }

  async function handleUpdateBudget(id: string) {
    if (!editLimit) return;

    try {
      const res = await fetch(`/api/budgets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ monthlyLimit: parseFloat(editLimit) }),
      });

      if (res.ok) {
        toast("Budget updated");
        setEditingId(null);
        setEditLimit("");
        fetchBudgets();
      } else {
        toast("Failed to update budget", "error");
      }
    } catch {
      toast("Something went wrong", "error");
    }
  }

  async function handleDeleteBudget() {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/budgets/${deleteId}`, { method: "DELETE" });
      if (res.ok) {
        toast("Budget deleted");
        fetchBudgets();
      } else {
        toast("Failed to delete budget", "error");
      }
    } catch {
      toast("Something went wrong", "error");
    } finally {
      setDeleteId(null);
    }
  }

  const budgetedCategoryIds = new Set(budgets.map((b) => b.category.id));
  const unbugdetedCategories = categories.filter(
    (c) => !budgetedCategoryIds.has(c.id) && c.name !== "Income" && c.name !== "Transfer"
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-title">Budgets</h1>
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

      {isLoading ? (
        <LoadingDots />
      ) : (
        <>
          {budgets.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {budgets.map((budget) => {
                const percentage = Math.min((budget.spent / budget.monthlyLimit) * 100, 100);
                const isEditing = editingId === budget.id;

                return (
                  <Card key={budget.id} padding="sm">
                    <div className="space-y-3 p-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: budget.category.color }}
                          />
                          <span className="font-medium text-gray-900 dark:text-dark-text">{budget.category.name}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingId(budget.id);
                              setEditLimit(String(budget.monthlyLimit));
                            }}
                            className="rounded p-1 text-gray-400 dark:text-dark-muted hover:text-gray-600 dark:text-dark-muted"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => setDeleteId(budget.id)}
                            className="rounded p-1 text-gray-400 dark:text-dark-muted hover:text-red-600"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="flex gap-2">
                          <input
                            type="number"
                            value={editLimit}
                            onChange={(e) => setEditLimit(e.target.value)}
                            className="block w-full rounded-lg border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface px-3 py-1.5 text-sm text-gray-900 dark:text-dark-text"
                          />
                          <Button size="sm" onClick={() => handleUpdateBudget(budget.id)}>Save</Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-baseline justify-between text-sm">
                            <span className="font-mono text-gray-900 dark:text-dark-text">
                              ${budget.spent.toFixed(2)}
                            </span>
                            <span className="text-gray-500 dark:text-dark-muted">
                              of ${budget.monthlyLimit.toFixed(2)}
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-dark-bg">
                            <div
                              className={`h-full rounded-full transition-all ${getProgressColor(
                                (budget.spent / budget.monthlyLimit) * 100
                              )}`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <div className="py-8 text-center">
                <p className="text-gray-600 dark:text-dark-muted">No budgets set for {formatMonth(month)}.</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-dark-muted">Add a budget to start tracking your spending.</p>
              </div>
            </Card>
          )}

          {showAddForm ? (
            <Card>
              <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-dark-text">Add Budget</h2>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-dark-muted mb-1">Category</label>
                  <select
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(e.target.value)}
                    className="block w-full rounded-lg border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface px-3 py-2 text-sm text-gray-900 dark:text-dark-text"
                  >
                    <option value="">Select category</option>
                    {unbugdetedCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 dark:text-dark-muted mb-1">Monthly limit ($)</label>
                  <input
                    type="number"
                    value={newLimit}
                    onChange={(e) => setNewLimit(e.target.value)}
                    placeholder="500"
                    className="block w-full rounded-lg border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface px-3 py-2 text-sm text-gray-900 dark:text-dark-text"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <Button onClick={handleAddBudget}>Add</Button>
                  <Button variant="ghost" onClick={() => setShowAddForm(false)}>Cancel</Button>
                </div>
              </div>
            </Card>
          ) : (
            <Button variant="secondary" onClick={() => setShowAddForm(true)}>
              Add Budget
            </Button>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={deleteId !== null}
        title="Delete this budget?"
        message="This will remove the budget. Your transactions are not affected."
        onConfirm={handleDeleteBudget}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
