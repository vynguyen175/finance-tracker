interface ImportLogEntry {
  id: string;
  filename: string;
  rowCount: number;
  skippedCount: number;
  importedAt: string;
}

interface ImportHistoryProps {
  logs: ImportLogEntry[];
  onDelete?: (id: string) => void;
  onDeleteAll?: () => void;
}

export function ImportHistory({ logs, onDelete, onDeleteAll }: ImportHistoryProps) {
  if (logs.length === 0) return null;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-dark-text">Import History</h2>
        {onDeleteAll && logs.length > 0 ? (
          <button
            onClick={onDeleteAll}
            className="text-xs text-gray-400 dark:text-dark-muted hover:text-red-600 transition-colors"
          >
            Delete all
          </button>
        ) : null}
      </div>
      <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-dark-border">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-dark-bg">
            <tr className="border-b border-gray-200 dark:border-dark-border">
              <th className="px-4 py-2 text-left font-medium text-gray-600 dark:text-dark-muted">Date</th>
              <th className="px-4 py-2 text-left font-medium text-gray-600 dark:text-dark-muted">File</th>
              <th className="px-4 py-2 text-right font-medium text-gray-600 dark:text-dark-muted">Imported</th>
              <th className="px-4 py-2 text-right font-medium text-gray-600 dark:text-dark-muted">Skipped</th>
              {onDelete ? (
                <th className="px-4 py-2 text-right font-medium text-gray-600 dark:text-dark-muted">Actions</th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-gray-100 dark:border-dark-border">
                <td className="px-4 py-2 text-gray-700 dark:text-dark-muted">
                  {new Date(log.importedAt).toLocaleDateString("en-CA")}
                </td>
                <td className="px-4 py-2 text-gray-900 dark:text-dark-text">{log.filename}</td>
                <td className="px-4 py-2 text-right font-mono text-gray-700 dark:text-dark-muted">{log.rowCount}</td>
                <td className="px-4 py-2 text-right font-mono text-gray-500 dark:text-dark-muted">{log.skippedCount}</td>
                {onDelete ? (
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => onDelete(log.id)}
                      className="text-gray-400 dark:text-dark-muted hover:text-red-600 transition-colors"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                      </svg>
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
