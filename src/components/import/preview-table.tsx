import { ParsedTransaction, ParseError } from "@/lib/csv-parser";

interface CategoryInfo {
  id: string;
  name: string;
  color: string;
}

interface PreviewTableProps {
  transactions: ParsedTransaction[];
  errors: ParseError[];
  duplicateIndices: Set<number>;
  categories?: (CategoryInfo | null)[];
}

export function PreviewTable({ transactions, errors, duplicateIndices, categories }: PreviewTableProps) {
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
              {categories ? (
                <th className="px-4 py-2 text-left font-medium text-zinc-600">Category</th>
              ) : null}
              <th className="px-4 py-2 text-left font-medium text-zinc-600">Status</th>
            </tr>
          </thead>
          <tbody>
            {errors.map((err) => (
              <tr key={`err-${err.row}`} className="border-b border-zinc-100 bg-red-50">
                <td colSpan={categories ? 4 : 3} className="px-4 py-2 text-red-700">
                  Row {err.row}: {err.message}
                </td>
                <td className="px-4 py-2">
                  <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">Error</span>
                </td>
              </tr>
            ))}
            {transactions.map((tx, i) => {
              const isDuplicate = duplicateIndices.has(i);
              const cat = categories?.[i];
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
                  {categories ? (
                    <td className="px-4 py-2">
                      {cat ? (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
                          style={{
                            backgroundColor: `${cat.color}20`,
                            color: cat.color,
                          }}
                        >
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
                          {cat.name}
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-400">Uncategorized</span>
                      )}
                    </td>
                  ) : null}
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
