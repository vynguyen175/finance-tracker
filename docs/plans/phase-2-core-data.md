# Phase 2: Core Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable users to upload TD Bank CSV files, parse and preview transactions, detect duplicates, import to database, and browse/search/filter/sort transactions with inline category editing.

**Architecture:** CSV is parsed client-side (browser) using a custom parser. Parsed data is sent to a server API route that validates with Zod, checks duplicates, and inserts into PostgreSQL via Prisma. Transactions page uses server-side filtering/pagination via query params passed to Prisma.

**Tech Stack:** Next.js 14 App Router, TypeScript, Prisma 7, Zod, Tailwind CSS

---

## File Map

```
src/
  lib/
    csv-parser.ts              # Parse TD CSV text into structured rows
    description-cleaner.ts     # Clean raw bank descriptions into readable names
    validators.ts              # ADD: import and transaction Zod schemas
  app/
    api/
      import/
        route.ts               # POST: validate, dedupe, insert transactions + import log
      transactions/
        route.ts               # GET: paginated, filtered, sorted transactions
        [id]/
          route.ts             # PATCH: update transaction category
    (app)/
      import/
        page.tsx               # REPLACE: full import page (upload, preview, confirm, history)
      transactions/
        page.tsx               # REPLACE: full transaction list with search/filter/sort
  components/
    import/
      file-upload.tsx          # Drag-and-drop file upload zone
      preview-table.tsx        # Table showing parsed transactions before import
      import-history.tsx       # Table of past imports
    transactions/
      transaction-table.tsx    # Transaction list table with sortable headers
      category-badge.tsx       # Clickable category badge with dropdown
      search-filters.tsx       # Search bar + filter controls
      pagination.tsx           # Page number navigation
```

---

### Task 1: CSV Parser

**Files:**
- Create: `src/lib/csv-parser.ts`

- [ ] **Step 1: Create the CSV parser**

Write to `src/lib/csv-parser.ts`:

```typescript
import { z } from "zod";

const CANADIAN_PROVINCES = [
  "AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT",
];

const CANADIAN_CITIES = [
  "TORONTO", "MISSISSAUGA", "BRAMPTON", "HAMILTON", "OTTAWA", "LONDON",
  "MARKHAM", "VAUGHAN", "KITCHENER", "WINDSOR", "RICHMOND HILL", "OAKVILLE",
  "BURLINGTON", "SCARBOROUGH", "ETOBICOKE", "NORTH YORK", "MONTREAL",
  "VANCOUVER", "CALGARY", "EDMONTON", "WINNIPEG",
];

const csvRowSchema = z.object({
  date: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, "Invalid date format"),
  description: z.string().min(1, "Description is empty"),
  amount: z.number().refine((n) => n !== 0, "Amount cannot be zero"),
});

export type ParsedTransaction = {
  date: string;
  rawDescription: string;
  description: string;
  amount: number;
};

export type ParseError = {
  row: number;
  raw: string;
  message: string;
};

export type ParseResult = {
  transactions: ParsedTransaction[];
  errors: ParseError[];
};

function isHeaderRow(line: string): boolean {
  const lower = line.toLowerCase();
  return lower.includes("date") && (lower.includes("description") || lower.includes("debit") || lower.includes("credit"));
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

function cleanDescription(raw: string): string {
  let cleaned = raw;

  // Remove trailing numbers and codes (#1234, *1234)
  cleaned = cleaned.replace(/[#*]\s*\d+/g, "");

  // Remove city/province suffixes
  for (const city of CANADIAN_CITIES) {
    const cityRegex = new RegExp(`\\s+${city}\\s*$`, "i");
    cleaned = cleaned.replace(cityRegex, "");
  }
  for (const prov of CANADIAN_PROVINCES) {
    const provRegex = new RegExp(`\\s+${prov}\\s*$`, "i");
    cleaned = cleaned.replace(provRegex, "");
  }

  // Remove trailing whitespace and common suffixes
  cleaned = cleaned.replace(/\s+$/, "");

  // Remove asterisks
  cleaned = cleaned.replace(/\*/g, " ").replace(/\s+/g, " ").trim();

  // Title case
  cleaned = cleaned
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return cleaned;
}

export function parseTdCsv(csvText: string): ParseResult {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((line) => line.trim() !== "");

  if (lines.length === 0) {
    return { transactions: [], errors: [{ row: 0, raw: "", message: "File is empty" }] };
  }

  const transactions: ParsedTransaction[] = [];
  const errors: ParseError[] = [];
  const startIndex = isHeaderRow(lines[0]) ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];
    const fields = parseCsvLine(line);

    if (fields.length < 4) {
      errors.push({ row: i + 1, raw: line, message: "Not enough columns" });
      continue;
    }

    const [dateStr, description, debitStr, creditStr] = fields;

    const debit = debitStr ? parseFloat(debitStr) : 0;
    const credit = creditStr ? parseFloat(creditStr) : 0;
    const amount = credit > 0 ? credit : debit;

    if (isNaN(amount) || amount === 0) {
      errors.push({ row: i + 1, raw: line, message: "Invalid or missing amount" });
      continue;
    }

    const validation = csvRowSchema.safeParse({ date: dateStr, description, amount });
    if (!validation.success) {
      const msg = validation.error.issues[0]?.message ?? "Invalid row";
      errors.push({ row: i + 1, raw: line, message: msg });
      continue;
    }

    transactions.push({
      date: dateStr,
      rawDescription: description,
      description: cleanDescription(description),
      amount: Math.round(amount * 100) / 100,
    });
  }

  return { transactions, errors };
}
```

- [ ] **Step 2: Verify it compiles**

```bash
cd C:/Users/vyn13/Desktop/finance-tracker
npx tsc --noEmit src/lib/csv-parser.ts 2>&1 || echo "Check errors above"
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/csv-parser.ts && git commit -m "feat: add TD CSV parser with description cleaning"
```

---

### Task 2: Zod Validators for Import and Transactions

**Files:**
- Modify: `src/lib/validators.ts`

- [ ] **Step 1: Add import and transaction schemas**

Add to the end of `src/lib/validators.ts`:

```typescript
export const importTransactionSchema = z.object({
  date: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, "Invalid date format"),
  rawDescription: z.string().min(1, "Description is required"),
  description: z.string().min(1, "Cleaned description is required"),
  amount: z.number().refine((n) => n !== 0, "Amount cannot be zero"),
});

export const importRequestSchema = z.object({
  filename: z.string().min(1, "Filename is required"),
  transactions: z
    .array(importTransactionSchema)
    .min(1, "No transactions to import")
    .max(10000, "Too many transactions (max 10,000)"),
});

export const transactionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  search: z.string().optional().default(""),
  category: z.string().optional().default(""),
  dateFrom: z.string().optional().default(""),
  dateTo: z.string().optional().default(""),
  minAmount: z.coerce.number().optional(),
  maxAmount: z.coerce.number().optional(),
  sortBy: z.enum(["date", "amount", "description", "category"]).default("date"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const categoryUpdateSchema = z.object({
  categoryId: z.string().nullable(),
});

export type ImportTransaction = z.infer<typeof importTransactionSchema>;
export type ImportRequest = z.infer<typeof importRequestSchema>;
export type TransactionQuery = z.infer<typeof transactionQuerySchema>;
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/validators.ts && git commit -m "feat: add Zod schemas for import and transaction queries"
```

---

### Task 3: Import API Route

**Files:**
- Create: `src/app/api/import/route.ts`

- [ ] **Step 1: Create the import endpoint**

Write to `src/app/api/import/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { importRequestSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = importRequestSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Invalid input";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const { filename, transactions } = parsed.data;
    const userId = session.user.id;

    // Check for duplicates against existing transactions
    const existing = await prisma.transaction.findMany({
      where: { userId },
      select: { date: true, amount: true, rawDescription: true },
    });

    const existingSet = new Set(
      existing.map((t) => `${t.date.toISOString()}|${t.amount}|${t.rawDescription}`)
    );

    const newTransactions: typeof transactions = [];
    let skippedCount = 0;

    for (const tx of transactions) {
      const [month, day, year] = tx.date.split("/");
      const dateObj = new Date(`${year}-${month}-${day}T00:00:00.000Z`);
      const key = `${dateObj.toISOString()}|${tx.amount}|${tx.rawDescription}`;

      if (existingSet.has(key)) {
        skippedCount++;
      } else {
        newTransactions.push(tx);
      }
    }

    // Create import log
    const importLog = await prisma.importLog.create({
      data: {
        userId,
        filename,
        rowCount: newTransactions.length,
        skippedCount,
      },
    });

    // Insert transactions
    if (newTransactions.length > 0) {
      const transactionData = newTransactions.map((tx) => {
        const [month, day, year] = tx.date.split("/");
        return {
          userId,
          date: new Date(`${year}-${month}-${day}T00:00:00.000Z`),
          description: tx.description,
          rawDescription: tx.rawDescription,
          amount: tx.amount,
          source: "td_csv",
          importLogId: importLog.id,
        };
      });

      await prisma.transaction.createMany({ data: transactionData });
    }

    return NextResponse.json({
      imported: newTransactions.length,
      skipped: skippedCount,
      importLogId: importLog.id,
    }, { status: 201 });
  } catch (error) {
    console.error("Import error:", error);
    return NextResponse.json(
      { error: "Something went wrong during import." },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/import/route.ts && git commit -m "feat: add import API route with duplicate detection"
```

---

### Task 4: Transactions API Route

**Files:**
- Create: `src/app/api/transactions/route.ts`

- [ ] **Step 1: Create the transactions endpoint**

Write to `src/app/api/transactions/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { transactionQuerySchema } from "@/lib/validators";

const PAGE_SIZE = 25;

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const params = Object.fromEntries(searchParams.entries());
    const parsed = transactionQuerySchema.safeParse(params);

    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? "Invalid query";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const { page, search, category, dateFrom, dateTo, minAmount, maxAmount, sortBy, sortOrder } = parsed.data;
    const userId = session.user.id;

    // Build where clause
    const where: any = { userId };

    if (search) {
      where.OR = [
        { description: { contains: search, mode: "insensitive" } },
        { rawDescription: { contains: search, mode: "insensitive" } },
      ];
    }

    if (category) {
      where.categoryId = category;
    }

    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) where.date.gte = new Date(dateFrom);
      if (dateTo) where.date.lte = new Date(dateTo);
    }

    if (minAmount !== undefined || maxAmount !== undefined) {
      where.amount = {};
      if (minAmount !== undefined) where.amount.gte = minAmount;
      if (maxAmount !== undefined) where.amount.lte = maxAmount;
    }

    // Build orderBy
    let orderBy: any;
    if (sortBy === "category") {
      orderBy = { category: { name: sortOrder } };
    } else {
      orderBy = { [sortBy]: sortOrder };
    }

    // Query with pagination
    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy,
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: {
          category: { select: { id: true, name: true, color: true, icon: true } },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    return NextResponse.json({
      transactions,
      total,
      page,
      totalPages: Math.ceil(total / PAGE_SIZE),
    });
  } catch (error) {
    console.error("Transactions error:", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/transactions/route.ts && git commit -m "feat: add transactions API with search, filter, sort, pagination"
```

---

### Task 5: Transaction Category Update API

**Files:**
- Create: `src/app/api/transactions/[id]/route.ts`

- [ ] **Step 1: Create the PATCH endpoint**

Write to `src/app/api/transactions/[id]/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { categoryUpdateSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = categoryUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    // Verify the transaction belongs to this user
    const transaction = await prisma.transaction.findFirst({
      where: { id: params.id, userId: session.user.id },
    });

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    // If a categoryId is provided, verify it belongs to this user
    if (parsed.data.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: parsed.data.categoryId, userId: session.user.id },
      });

      if (!category) {
        return NextResponse.json({ error: "Category not found" }, { status: 404 });
      }
    }

    const updated = await prisma.transaction.update({
      where: { id: params.id },
      data: {
        categoryId: parsed.data.categoryId,
        isManualCategory: true,
      },
      include: {
        category: { select: { id: true, name: true, color: true, icon: true } },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Transaction update error:", error);
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 }
    );
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/transactions/[id]/route.ts && git commit -m "feat: add transaction category update endpoint"
```

---

### Task 6: File Upload Component

**Files:**
- Create: `src/components/import/file-upload.tsx`

- [ ] **Step 1: Create the drag-and-drop upload component**

Write to `src/components/import/file-upload.tsx`:

```tsx
"use client";

import { useState, useRef, DragEvent } from "react";

interface FileUploadProps {
  onFileSelected: (file: File) => void;
  isLoading?: boolean;
}

export function FileUpload({ onFileSelected, isLoading }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function validateFile(file: File): boolean {
    setError("");

    if (!file.name.endsWith(".csv")) {
      setError("Please upload a CSV file.");
      return false;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File is too large. Maximum size is 5MB.");
      return false;
    }

    return true;
  }

  function handleFile(file: File) {
    if (validateFile(file)) {
      onFileSelected(file);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  return (
    <div>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 transition-colors ${
          isDragging
            ? "border-emerald-500 bg-emerald-50"
            : "border-zinc-300 hover:border-zinc-400 hover:bg-zinc-50"
        } ${isLoading ? "pointer-events-none opacity-50" : ""}`}
      >
        <svg className="mb-3 h-10 w-10 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
        </svg>
        <p className="text-sm font-medium text-zinc-700">
          {isDragging ? "Drop your CSV file here" : "Drag and drop your TD CSV file here"}
        </p>
        <p className="mt-1 text-xs text-zinc-500">or click to browse (max 5MB)</p>
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          onChange={handleInputChange}
          className="hidden"
        />
      </div>
      {error ? (
        <p className="mt-2 text-sm text-red-600">{error}</p>
      ) : null}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/import/file-upload.tsx && git commit -m "feat: add drag-and-drop CSV file upload component"
```

---

### Task 7: Preview Table Component

**Files:**
- Create: `src/components/import/preview-table.tsx`

- [ ] **Step 1: Create the preview table**

Write to `src/components/import/preview-table.tsx`:

```tsx
import { ParsedTransaction, ParseError } from "@/lib/csv-parser";

interface PreviewTableProps {
  transactions: ParsedTransaction[];
  errors: ParseError[];
  duplicateIndices: Set<number>;
}

export function PreviewTable({ transactions, errors, duplicateIndices }: PreviewTableProps) {
  const newCount = transactions.filter((_, i) => !duplicateIndices.has(i)).length;
  const dupCount = duplicateIndices.size;
  const errCount = errors.length;

  return (
    <div>
      <div className="mb-4 flex gap-4 text-sm">
        <span className="text-zinc-700">
          <span className="font-medium text-emerald-600">{newCount}</span> new
        </span>
        {dupCount > 0 ? (
          <span className="text-zinc-700">
            <span className="font-medium text-amber-600">{dupCount}</span> duplicates
          </span>
        ) : null}
        {errCount > 0 ? (
          <span className="text-zinc-700">
            <span className="font-medium text-red-600">{errCount}</span> errors
          </span>
        ) : null}
      </div>

      <div className="max-h-96 overflow-auto rounded-lg border border-zinc-200">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-zinc-50">
            <tr className="border-b border-zinc-200">
              <th className="px-4 py-2 text-left font-medium text-zinc-600">Date</th>
              <th className="px-4 py-2 text-left font-medium text-zinc-600">Description</th>
              <th className="px-4 py-2 text-right font-medium text-zinc-600">Amount</th>
              <th className="px-4 py-2 text-left font-medium text-zinc-600">Status</th>
            </tr>
          </thead>
          <tbody>
            {errors.map((err) => (
              <tr key={`err-${err.row}`} className="border-b border-zinc-100 bg-red-50">
                <td colSpan={3} className="px-4 py-2 text-red-700">
                  Row {err.row}: {err.message}
                </td>
                <td className="px-4 py-2">
                  <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Error</span>
                </td>
              </tr>
            ))}
            {transactions.map((tx, i) => {
              const isDuplicate = duplicateIndices.has(i);
              return (
                <tr
                  key={i}
                  className={`border-b border-zinc-100 ${isDuplicate ? "bg-amber-50" : ""}`}
                >
                  <td className="px-4 py-2 text-zinc-700">{tx.date}</td>
                  <td className="px-4 py-2 text-zinc-900">{tx.description}</td>
                  <td className={`px-4 py-2 text-right font-mono ${tx.amount < 0 ? "text-red-600" : "text-emerald-600"}`}>
                    {tx.amount < 0 ? "-" : "+"}${Math.abs(tx.amount).toFixed(2)}
                  </td>
                  <td className="px-4 py-2">
                    {isDuplicate ? (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">Duplicate</span>
                    ) : (
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">New</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/import/preview-table.tsx && git commit -m "feat: add import preview table with duplicate and error highlighting"
```

---

### Task 8: Import History Component

**Files:**
- Create: `src/components/import/import-history.tsx`

- [ ] **Step 1: Create the import history table**

Write to `src/components/import/import-history.tsx`:

```tsx
interface ImportLogEntry {
  id: string;
  filename: string;
  rowCount: number;
  skippedCount: number;
  importedAt: string;
}

interface ImportHistoryProps {
  logs: ImportLogEntry[];
}

export function ImportHistory({ logs }: ImportHistoryProps) {
  if (logs.length === 0) return null;

  return (
    <div>
      <h2 className="mb-3 text-lg font-semibold text-zinc-900">Import History</h2>
      <div className="overflow-hidden rounded-lg border border-zinc-200">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50">
            <tr className="border-b border-zinc-200">
              <th className="px-4 py-2 text-left font-medium text-zinc-600">Date</th>
              <th className="px-4 py-2 text-left font-medium text-zinc-600">File</th>
              <th className="px-4 py-2 text-right font-medium text-zinc-600">Imported</th>
              <th className="px-4 py-2 text-right font-medium text-zinc-600">Skipped</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-zinc-100">
                <td className="px-4 py-2 text-zinc-700">
                  {new Date(log.importedAt).toLocaleDateString("en-CA")}
                </td>
                <td className="px-4 py-2 text-zinc-900">{log.filename}</td>
                <td className="px-4 py-2 text-right font-mono text-zinc-700">{log.rowCount}</td>
                <td className="px-4 py-2 text-right font-mono text-zinc-500">{log.skippedCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/import/import-history.tsx && git commit -m "feat: add import history table component"
```

---

### Task 9: Import Page

**Files:**
- Replace: `src/app/(app)/import/page.tsx`

- [ ] **Step 1: Build the full import page**

Write to `src/app/(app)/import/page.tsx`:

```tsx
"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/import/file-upload";
import { PreviewTable } from "@/components/import/preview-table";
import { ImportHistory } from "@/components/import/import-history";
import { parseTdCsv, ParsedTransaction, ParseError } from "@/lib/csv-parser";

type ImportStep = "upload" | "preview" | "done";

interface ImportResult {
  imported: number;
  skipped: number;
}

interface ImportLogEntry {
  id: string;
  filename: string;
  rowCount: number;
  skippedCount: number;
  importedAt: string;
}

export default function ImportPage() {
  const [step, setStep] = useState<ImportStep>("upload");
  const [filename, setFilename] = useState("");
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);
  const [errors, setErrors] = useState<ParseError[]>([]);
  const [duplicateIndices, setDuplicateIndices] = useState<Set<number>>(new Set());
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [importError, setImportError] = useState("");
  const [history, setHistory] = useState<ImportLogEntry[]>([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  async function fetchHistory() {
    try {
      const res = await fetch("/api/import");
      if (res.ok) {
        const data = await res.json();
        setHistory(data.logs);
      }
    } catch {
      // History is non-critical, fail silently
    }
  }

  function handleFileSelected(file: File) {
    setFilename(file.name);
    setImportError("");

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const parsed = parseTdCsv(text);
      setTransactions(parsed.transactions);
      setErrors(parsed.errors);
      setDuplicateIndices(new Set());
      setStep("preview");
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    setIsImporting(true);
    setImportError("");

    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename,
          transactions: transactions.filter((_, i) => !duplicateIndices.has(i)),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setImportError(data.error);
        setIsImporting(false);
        return;
      }

      setResult({ imported: data.imported, skipped: data.skipped });
      setStep("done");
      fetchHistory();
    } catch {
      setImportError("Something went wrong. Please try again.");
    } finally {
      setIsImporting(false);
    }
  }

  function handleReset() {
    setStep("upload");
    setFilename("");
    setTransactions([]);
    setErrors([]);
    setDuplicateIndices(new Set());
    setResult(null);
    setImportError("");
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-zinc-900">Import Transactions</h1>

      <Card>
        {step === "upload" ? (
          <FileUpload onFileSelected={handleFileSelected} />
        ) : null}

        {step === "preview" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-zinc-900">
                Preview: {filename}
              </h2>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={handleReset}>
                  Cancel
                </Button>
                <Button
                  onClick={handleImport}
                  isLoading={isImporting}
                  disabled={transactions.length === 0}
                >
                  Import {transactions.filter((_, i) => !duplicateIndices.has(i)).length} transactions
                </Button>
              </div>
            </div>

            {importError ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{importError}</p>
            ) : null}

            <PreviewTable
              transactions={transactions}
              errors={errors}
              duplicateIndices={duplicateIndices}
            />
          </div>
        ) : null}

        {step === "done" && result ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
              <svg className="h-6 w-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-zinc-900">Import Complete</h2>
            <p className="text-sm text-zinc-600">
              {result.imported} transactions imported
              {result.skipped > 0 ? `, ${result.skipped} duplicates skipped` : ""}
            </p>
            <Button onClick={handleReset}>Import Another File</Button>
          </div>
        ) : null}
      </Card>

      <ImportHistory logs={history} />
    </div>
  );
}
```

- [ ] **Step 2: Add GET handler to import route for history**

Add to `src/app/api/import/route.ts`, before the POST function:

```typescript
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const logs = await prisma.importLog.findMany({
      where: { userId: session.user.id },
      orderBy: { importedAt: "desc" },
      take: 20,
    });

    return NextResponse.json({ logs });
  } catch (error) {
    console.error("Import history error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/"(app)"/import/page.tsx src/app/api/import/route.ts && git commit -m "feat: add full import page with upload, preview, and import flow"
```

---

### Task 10: Category Badge Component

**Files:**
- Create: `src/components/transactions/category-badge.tsx`

- [ ] **Step 1: Create the clickable category badge**

Write to `src/components/transactions/category-badge.tsx`:

```tsx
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
        <div className="absolute left-0 top-full z-10 mt-1 w-48 rounded-lg border border-zinc-200 bg-white py-1 shadow-lg">
          <button
            onClick={() => { onCategoryChange(null); setIsOpen(false); }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-zinc-500 hover:bg-zinc-50"
          >
            <span className="h-2 w-2 rounded-full bg-zinc-300" />
            Uncategorized
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => { onCategoryChange(cat.id); setIsOpen(false); }}
              className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-zinc-50 ${
                category?.id === cat.id ? "bg-zinc-50 font-medium" : "text-zinc-700"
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
```

- [ ] **Step 2: Commit**

```bash
git add src/components/transactions/category-badge.tsx && git commit -m "feat: add clickable category badge with dropdown"
```

---

### Task 11: Pagination Component

**Files:**
- Create: `src/components/transactions/pagination.tsx`

- [ ] **Step 1: Create the pagination component**

Write to `src/components/transactions/pagination.tsx`:

```tsx
interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  function getPageNumbers(): (number | "...")[] {
    const pages: (number | "...")[] = [];

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }

    pages.push(1);
    if (page > 3) pages.push("...");

    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    for (let i = start; i <= end; i++) pages.push(i);

    if (page < totalPages - 2) pages.push("...");
    pages.push(totalPages);

    return pages;
  }

  return (
    <div className="flex items-center justify-center gap-1">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className="rounded-lg px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Previous
      </button>

      {getPageNumbers().map((p, i) =>
        p === "..." ? (
          <span key={`dots-${i}`} className="px-2 text-sm text-zinc-400">...</span>
        ) : (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
              p === page
                ? "bg-emerald-600 text-white"
                : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            {p}
          </button>
        )
      )}

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages}
        className="rounded-lg px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Next
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/transactions/pagination.tsx && git commit -m "feat: add pagination component"
```

---

### Task 12: Search and Filters Component

**Files:**
- Create: `src/components/transactions/search-filters.tsx`

- [ ] **Step 1: Create the search and filter controls**

Write to `src/components/transactions/search-filters.tsx`:

```tsx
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
  }, [search, category, dateFrom, dateTo]);

  return (
    <div className="space-y-3">
      <Input
        label="Search transactions"
        placeholder="Search by description..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1">
          <label className="block text-sm font-medium text-zinc-700">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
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
```

- [ ] **Step 2: Commit**

```bash
git add src/components/transactions/search-filters.tsx && git commit -m "feat: add search and filter controls with debounced search"
```

---

### Task 13: Transactions Page

**Files:**
- Replace: `src/app/(app)/transactions/page.tsx`

- [ ] **Step 1: Build the full transactions page**

Write to `src/app/(app)/transactions/page.tsx`:

```tsx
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
      // Handle error silently for now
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
      // Handle error silently for now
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

  // Empty state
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
```

- [ ] **Step 2: Commit**

```bash
git add src/app/"(app)"/transactions/page.tsx && git commit -m "feat: add transactions page with search, filter, sort, pagination, inline category edit"
```

---

### Task 14: Categories API Route

The transactions page needs to fetch categories for the filter dropdown and category badge. This was referenced in Task 13 but not yet created.

**Files:**
- Create: `src/app/api/categories/route.ts`

- [ ] **Step 1: Create the categories endpoint**

Write to `src/app/api/categories/route.ts`:

```typescript
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const categories = await prisma.category.findMany({
      where: { userId: session.user.id },
      orderBy: { name: "asc" },
      select: { id: true, name: true, color: true, icon: true },
    });

    return NextResponse.json({ categories });
  } catch (error) {
    console.error("Categories error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/categories/route.ts && git commit -m "feat: add categories API route"
```

---

### Task 15: End-to-End Test

- [ ] **Step 1: Start the dev server**

```bash
cd C:/Users/vyn13/Desktop/finance-tracker
npm run dev
```

- [ ] **Step 2: Test the import flow**

1. Go to `/import`
2. Create a test CSV file on your desktop called `test-td.csv` with this content:

```
01/15/2026,TIM HORTONS #4521,-4.75,,1245.30
01/15/2026,UBER *TRIP,-23.40,,1221.90
01/16/2026,PAYROLL DEPOSIT,,2500.00,3721.90
01/16/2026,SHOPPERS DRUG MART TORONTO ON,-32.15,,3689.75
01/17/2026,NETFLIX.COM,-15.99,,3673.76
```

3. Upload it on the import page
4. Verify the preview shows 5 transactions with cleaned descriptions
5. Click Import
6. Verify success message shows "5 transactions imported"
7. Upload the same file again, verify duplicates are detected and skipped
8. Check import history table shows both imports

- [ ] **Step 3: Test the transactions page**

1. Go to `/transactions`
2. Verify all 5 transactions appear in the table
3. Test search (type "tim" and verify only Tim Hortons shows)
4. Test sort (click Amount header)
5. Test category edit (click Uncategorized on a transaction, select a category)
6. Verify the category badge updates

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "chore: Phase 2 complete, CSV import and transaction management working"
```

---

## Phase 2 Checklist

After completing all tasks:

- [ ] TD CSV parser handles real bank export format
- [ ] Descriptions cleaned (remove codes, cities, title case)
- [ ] Duplicate detection prevents reimporting same transactions
- [ ] Import page: upload, preview with error/duplicate highlighting, confirm, history
- [ ] Transactions page: search, filter by category/date, sort by columns, pagination
- [ ] Inline category editing with dropdown
- [ ] All API routes: session check, Zod validation, userId filtering
- [ ] Full flow tested end-to-end
