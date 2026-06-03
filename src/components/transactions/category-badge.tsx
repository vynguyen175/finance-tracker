"use client";

import { useState, useRef, useEffect } from "react";

interface Category {
  id: string;
  name: string;
  color: string;
}

interface CategoryBadgeProps {
  category: Category | null;
  categories: Category[];
  onCategoryChange: (categoryId: string | null) => void;
}

export function CategoryBadge({ category, categories, onCategoryChange }: CategoryBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors hover:opacity-80"
        style={{
          backgroundColor: category ? `${category.color}20` : "#f4f4f5",
          color: category ? category.color : "#71717a",
        }}
      >
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: category?.color ?? "#a1a1aa" }}
        />
        {category?.name ?? "Uncategorized"}
      </button>

      {isOpen ? (
        <div className="absolute left-0 top-full z-10 mt-1 w-48 rounded-lg border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-surface py-1 shadow-lg">
          <button
            onClick={() => { onCategoryChange(null); setIsOpen(false); }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-gray-500 dark:text-dark-muted hover:bg-gray-50 dark:hover:bg-dark-bg dark:bg-dark-bg"
          >
            <span className="h-2 w-2 rounded-full bg-gray-300" />
            Uncategorized
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => { onCategoryChange(cat.id); setIsOpen(false); }}
              className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-gray-50 dark:hover:bg-dark-bg dark:bg-dark-bg ${
                category?.id === cat.id ? "bg-gray-50 dark:bg-dark-bg font-medium" : "text-gray-700 dark:text-dark-muted"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
              {cat.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
