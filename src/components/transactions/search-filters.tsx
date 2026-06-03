"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";

interface Category {
  id: string;
  name: string;
  color: string;
}

interface Filters {
  search: string;
  category: string;
  dateFrom: string;
  dateTo: string;
}

interface SearchFiltersProps {
  categories: Category[];
  onFiltersChange: (filters: Filters) => void;
}

export function SearchFilters({ categories, onFiltersChange }: SearchFiltersProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      onFiltersChange({ search, category, dateFrom, dateTo });
    }, 300);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, category, dateFrom, dateTo]);

  return (
    <div className="space-y-3">
      <Input
        label="Search transactions"
        placeholder="Search by description..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label className="block text-sm font-medium text-gray-700 dark:text-dark-muted">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="block w-full rounded-lg border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface px-3 py-2 text-sm text-gray-900 dark:text-dark-text focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="" className="bg-white dark:bg-dark-surface text-gray-900 dark:text-dark-text">All categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id} className="bg-white dark:bg-dark-surface text-gray-900 dark:text-dark-text">{cat.name}</option>
            ))}
          </select>
        </div>

        <Input
          label="From date"
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />

        <Input
          label="To date"
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
        />
      </div>
    </div>
  );
}
