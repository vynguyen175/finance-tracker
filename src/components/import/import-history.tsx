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
