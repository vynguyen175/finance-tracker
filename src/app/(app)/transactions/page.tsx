"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CategoryBadge } from "@/components/transactions/category-badge";
import { Pagination } from "@/components/transactions/pagination";
import { SearchFilters } from "@/components/transactions/search-filters";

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
  const [data, setData] = useState<TransactionsResponse | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortBy>("date");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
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

  async function handleCategoryChange(transactionId: string, categoryId: string | null) {
    try {
      const res = await fetch(`/api/transactions/${transactionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId }),
      });

      if (res.ok) {
        fetchTransactions();
      }
    } catch {
      // Handle silently
    }
  }

  function SortHeader({ column, label }: { column: SortBy; label: string }) {
    const isActive = sortBy === column;
    return (
      <th
        onClick={() => handleSort(column)}
        className="cursor-pointer px-4 py-3 text-left text-sm font-medium text-zinc-600 hover:text-zinc-900"
      >
        <span className="inline-flex items-center gap-1">
          {label}
          {isActive ? (
            <span className="text-emerald-600">{sortOrder === "asc" ? "\u2191" : "\u2193"}</span>
          ) : null}
        </span>
      </th>
    );
  }

  if (!isLoading && data && data.total === 0 && !filters.search && !filters.category && !filters.dateFrom) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-zinc-900">Transactions</h1>
        <Card>
          <div className="py-12 text-center">
            <p className="text-zinc-600">No transactions yet.</p>
            <p className="mt-1 text-sm text-zinc-500">Import your first CSV to get started.</p>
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
      <h1 className="text-2xl font-bold text-zinc-900">Transactions</h1>

      <Card padding="sm">
        <SearchFilters categories={categories} onFiltersChange={handleFiltersChange} />
      </Card>

      <Card padding="sm">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
          </div>
        ) : data && data.transactions.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-200">
                    <SortHeader column="date" label="Date" />
                    <SortHeader column="description" label="Description" />
                    <SortHeader column="amount" label="Amount" />
                    <SortHeader column="category" label="Category" />
                  </tr>
                </thead>
                <tbody>
                  {data.transactions.map((tx) => (
                    <tr key={tx.id} className="border-b border-zinc-100 hover:bg-zinc-50">
                      <td className="px-4 py-3 text-zinc-600">
                        {new Date(tx.date).toLocaleDateString("en-CA")}
                      </td>
                      <td className="px-4 py-3 text-zinc-900">{tx.description}</td>
                      <td className={`px-4 py-3 text-right font-mono ${
                        Number(tx.amount) < 0 ? "text-red-600" : "text-emerald-600"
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-zinc-200 px-4 py-3">
              <div className="flex items-center justify-between">
                <p className="text-sm text-zinc-500">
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
            <p className="text-zinc-600">No transactions match your filters.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
