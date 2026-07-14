import type { QueryResult } from "@/lib/types";

export default function SqlResultTable({ result, sql }: { result: QueryResult; sql?: string }) {
  return (
    <div className="rounded-lg border border-line bg-panel overflow-hidden">
      {sql && (
        <pre className="px-4 py-3 text-xs font-mono text-mist/90 border-b border-line overflow-x-auto whitespace-pre-wrap">
          {sql}
        </pre>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-fog text-xs uppercase tracking-wide">
              {result.columns.map((col) => (
                <th key={col} className="text-left font-medium px-4 py-2 whitespace-nowrap">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row, i) => (
              <tr key={i} className="border-b border-line/50 last:border-0 hover:bg-white/[0.02]">
                {row.map((cell, j) => (
                  <td key={j} className="px-4 py-2 whitespace-nowrap text-mist font-mono text-xs">
                    {cell === null ? <span className="text-fog/60">null</span> : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-2 text-xs text-fog border-t border-line flex justify-between">
        <span>{result.row_count} row{result.row_count === 1 ? "" : "s"}</span>
        <span>{result.execution_time_ms}ms</span>
      </div>
    </div>
  );
}
