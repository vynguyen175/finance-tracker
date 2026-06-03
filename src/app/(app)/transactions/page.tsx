"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CategoryBadge } from "@/components/transactions/category-badge";
import { Pagination } from "@/components/transactions/pagination";
import { SearchFilters } from "@/components/transactions/search-filters";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { LoadingDots } from "@/components/ui/loading-dots";
import { EditTransaction } from "@/components/transactions/edit-transaction";

interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
}

interface Transaction {
  id: string;
  date: string;
  description: string;
  rawDescription: string;
  amount: string;
  category: Category | null;
}

interface TransactionsResponse {
  transactions: Transaction[];
  total: number;
  page: number;
  totalPages: number;
}

type SortBy = "date" | "amount" | "description" | "category";
type SortOrder = "asc" | "desc";

export default function TransactionsPage() {
  const { toast } = useToast();
  const [data, setData] = useState<TransactionsResponse | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState({
    search: "",
    category: "",
    dateFrom: "",
    dateTo: "",
  });

  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      sortBy,
      sortOrder,
      ...(filters.search && { search: filters.search }),
      ...(filters.category && { category: filters.category }),
      ...(filters.dateFrom && { dateFrom: filters.dateFrom }),
      ...(filters.dateTo && { dateTo: filters.dateTo }),
    });

    try {
      const res = await fetch(`/api/transactions?${params}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch {
      // Handle silently
    } finally {
      setIsLoading(false);
    }
  }, [page, sortBy, sortOrder, filters]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await fetch("/api/categories");
        if (res.ok) {
          const json = await res.json();
          setCategories(json.categories);
        }
      } catch {
        // Non-critical
      }
    }
    fetchCategories();
  }, []);

  function handleSort(column: SortBy) {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder(column === "date" ? "desc" : "asc");
    }
    setPage(1);
  }

  function handleFiltersChange(newFilters: typeof filters) {
    setFilters(newFilters);
    setPage(1);
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/transactions/${deleteId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast("Transaction deleted");
        fetchTransactions();
      } else {
        toast("Failed to delete transaction", "error");
      }
    } catch {
      toast("Something went wrong", "error");
    } finally {
      setDeleteId(null);
    }
  }

  async function handleEdit(id: string, data: { description: string; amount: number; date: string }) {
    try {
      const res = await fetch(`/api/transactions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        toast("Transaction updated");
        setEditingTx(null);
        fetchTransactions();
      } else {
        toast("Failed to update transaction", "error");
      }
    } catch {
      toast("Something went wrong", "error");
    }
  }

  async function handleCategoryChange(transactionId: string, categoryId: string | null) {
    try {
      const res = await fetch(`/api/transactions/${transactionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId }),
      });

      if (res.ok) {
        toast("Category updated");
        fetchTransactions();
      } else {
        toast("Failed to update category", "error");
      }
    } catch {
      toast("Something went wrong", "error");
    }
  }

  function SortHeader({ column, label }: { column: SortBy; label: string }) {
    const isActive = sortBy === column;
    return (
      <th
        onClick={() => handleSort(column)}
        className="cursor-pointer px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-dark-muted hover:text-gray-900 dark:text-dark-text"
      >
        <span className="inline-flex items-center gap-1">
          {label}
          {isActive ? (
            <span className="text-[#0d6efd]">{sortOrder === "asc" ? "\u2191" : "\u2193"}</span>
          ) : null}
        </span>
      </th>
    );
  }

  if (!isLoading && data && data.total === 0 && !filters.search && !filters.category && !filters.dateFrom) {
    return (
      <div className="space-y-6">
        <h1 className="page-title">Transactions</h1>
        <Card>
          <div className="py-12 text-center">
            <p className="text-gray-600 dark:text-dark-muted">No transactions yet.</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-dark-muted">Import your first CSV to get started.</p>
            <Link href="/import">
              <Button className="mt-4">Import CSV</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="page-title">Transactions</h1>

      <Card padding="sm">
        <SearchFilters categories={categories} onFiltersChange={handleFiltersChange} />
      </Card>

      <Card padding="sm">
        {isLoading ? (
          <LoadingDots />
        ) : data && data.transactions.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-dark-border">
                    <SortHeader column="date" label="Date" />
                    <SortHeader column="description" label="Description" />
                    <SortHeader column="amount" label="Amount" />
                    <SortHeader column="category" label="Category" />
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-600 dark:text-dark-muted">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.transactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-gray-100 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg dark:bg-dark-bg">
                      <td className="px-4 py-3 text-gray-600 dark:text-dark-muted">
                        {new Date(tx.date).toLocaleDateString("en-CA")}
                      </td>
                      <td className="px-4 py-3 text-gray-900 dark:text-dark-text">{tx.description}</td>
                      <td className={`px-4 py-3 text-right font-mono ${
                        Number(tx.amount) < 0 ? "text-red-600" : "text-[#0d6efd]"
                      }`}>
                        {Number(tx.amount) < 0 ? "-" : "+"}${Math.abs(Number(tx.amount)).toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <CategoryBadge
                          category={tx.category}
                          categories={categories}
                          onCategoryChange={(catId) => handleCategoryChange(tx.id, catId)}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setEditingTx(tx)}
                            className="text-gray-400 dark:text-dark-muted hover:text-gray-600 dark:hover:text-dark-text transition-colors"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => setDeleteId(tx.id)}
                            className="text-gray-400 dark:text-dark-muted hover:text-red-600 transition-colors"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-gray-200 dark:border-dark-border px-4 py-3">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500 dark:text-dark-muted">
                  {data.total} transaction{data.total !== 1 ? "s" : ""} total
                </p>
                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  onPageChange={setPage}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="py-12 text-center">
            <p className="text-gray-600 dark:text-dark-muted">No transactions match your filters.</p>
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={deleteId !== null}
        title="Delete transaction?"
        message="This transaction will be permanently removed. This cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      <EditTransaction
        isOpen={editingTx !== null}
        transaction={editingTx}
        onSave={handleEdit}
        onCancel={() => setEditingTx(null)}
      />
    </div>
  );
}
