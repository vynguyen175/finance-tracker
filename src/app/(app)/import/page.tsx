"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/import/file-upload";
import { PreviewTable } from "@/components/import/preview-table";
import { ImportHistory } from "@/components/import/import-history";
import { parseTdCsv, ParsedTransaction, ParseError } from "@/lib/csv-parser";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";

type ImportStep = "upload" | "preview" | "categorized" | "done";

interface CategoryInfo {
  id: string;
  name: string;
  color: string;
}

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
  const { toast } = useToast();
  const [step, setStep] = useState<ImportStep>("upload");
  const [filename, setFilename] = useState("");
  const [deleteImportId, setDeleteImportId] = useState<string | null>(null);
  const [showDeleteAll, setShowDeleteAll] = useState(false);
  const [deleteAllConfirm, setDeleteAllConfirm] = useState("");
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);
  const [errors, setErrors] = useState<ParseError[]>([]);
  const [duplicateIndices, setDuplicateIndices] = useState<Set<number>>(new Set());
  const [categories, setCategories] = useState<(CategoryInfo | null)[]>([]);
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [usedAI, setUsedAI] = useState(false);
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
      // History is non-critical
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
      setCategories([]);
      setStep("preview");
    };
    reader.readAsText(file);
  }

  async function handleCategorize() {
    setIsCategorizing(true);
    setImportError("");

    try {
      const descriptions = transactions.map((tx) => tx.rawDescription);
      const res = await fetch("/api/categorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ descriptions }),
      });

      if (!res.ok) {
        setImportError("Categorization failed. You can still import without categories.");
        setIsCategorizing(false);
        return;
      }

      const data = await res.json();
      setCategories(data.categories);
      setUsedAI(data.usedAI);
      setStep("categorized");
    } catch {
      setImportError("Categorization failed. You can still import without categories.");
    } finally {
      setIsCategorizing(false);
    }
  }

  async function handleImport() {
    setIsImporting(true);
    setImportError("");

    try {
      const txToImport = transactions
        .map((tx, i) => ({
          ...tx,
          categoryId: categories[i]?.id ?? null,
        }))
        .filter((_, i) => !duplicateIndices.has(i));

      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename,
          transactions: txToImport,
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
    setCategories([]);
    setUsedAI(false);
    setResult(null);
    setImportError("");
  }

  const newCount = transactions.filter((_, i) => !duplicateIndices.has(i)).length;

  return (
    <div className="space-y-6">
      <h1 className="page-title">Import Transactions</h1>

      <Card>
        {step === "upload" ? (
          <FileUpload onFileSelected={handleFileSelected} />
        ) : null}

        {step === "preview" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                Preview: {filename}
              </h2>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={handleReset}>
                  Cancel
                </Button>
                <Button
                  onClick={handleCategorize}
                  isLoading={isCategorizing}
                  disabled={transactions.length === 0}
                >
                  Categorize {newCount} transactions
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

            <div className="flex justify-end">
              <Button variant="ghost" onClick={handleImport} isLoading={isImporting}>
                Skip categorization and import
              </Button>
            </div>
          </div>
        ) : null}

        {step === "categorized" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text">
                  Review Categories: {filename}
                </h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-dark-muted">
                  Categorized using {usedAI ? "AI" : "keyword matching"}. Review before importing.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={handleReset}>
                  Cancel
                </Button>
                <Button
                  onClick={handleImport}
                  isLoading={isImporting}
                  disabled={transactions.length === 0}
                >
                  Import {newCount} transactions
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
              categories={categories}
            />
          </div>
        ) : null}

        {step === "done" && result ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <svg className="h-6 w-6 text-[#0d6efd]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text">Import Complete</h2>
            <p className="text-sm text-gray-600 dark:text-dark-muted">
              {result.imported} transactions imported
              {result.skipped > 0 ? `, ${result.skipped} duplicates skipped` : ""}
            </p>
            <Button onClick={handleReset}>Import Another File</Button>
          </div>
        ) : null}
      </Card>

      <ImportHistory
        logs={history}
        onDelete={(id) => setDeleteImportId(id)}
        onDeleteAll={() => setShowDeleteAll(true)}
      />

      <ConfirmDialog
        isOpen={deleteImportId !== null}
        title="Delete this import?"
        message="This will permanently delete this import and all its transactions."
        onConfirm={async () => {
          if (!deleteImportId) return;
          try {
            const res = await fetch(`/api/import/${deleteImportId}`, { method: "DELETE" });
            if (res.ok) {
              toast("Import and transactions deleted");
              fetchHistory();
            } else {
              toast("Failed to delete import", "error");
            }
          } catch {
            toast("Something went wrong", "error");
          } finally {
            setDeleteImportId(null);
          }
        }}
        onCancel={() => setDeleteImportId(null)}
      />

      {showDeleteAll ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40" onClick={() => { setShowDeleteAll(false); setDeleteAllConfirm(""); }} />
          <div className="relative z-10 w-full max-w-sm rounded bg-white dark:bg-dark-surface p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 dark:text-dark-text">Delete all data?</h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-dark-muted">
              This will permanently delete all imports, transactions, and alerts. This cannot be undone.
            </p>
            <div className="mt-4 space-y-3">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700 dark:text-dark-muted">
                  Type <span className="font-bold">DELETE ALL</span> to confirm
                </label>
                <input
                  type="text"
                  value={deleteAllConfirm}
                  onChange={(e) => setDeleteAllConfirm(e.target.value)}
                  placeholder="DELETE ALL"
                  className="block w-full rounded border border-gray-300 dark:border-dark-border bg-white dark:bg-dark-surface text-gray-900 dark:text-dark-text px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => { setShowDeleteAll(false); setDeleteAllConfirm(""); }}
                  className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-dark-muted bg-gray-100 dark:bg-dark-bg rounded hover:bg-gray-200 dark:bg-dark-border"
                >
                  Cancel
                </button>
                <button
                  disabled={deleteAllConfirm !== "DELETE ALL"}
                  onClick={async () => {
                    try {
                      const res = await fetch("/api/import", { method: "DELETE" });
                      if (res.ok) {
                        toast("All data deleted");
                        fetchHistory();
                      } else {
                        toast("Failed to delete", "error");
                      }
                    } catch {
                      toast("Something went wrong", "error");
                    } finally {
                      setShowDeleteAll(false);
                      setDeleteAllConfirm("");
                    }
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Delete everything
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
